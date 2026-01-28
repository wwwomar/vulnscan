"""
Vulnerability Scanner Engine

Core scanning functionality including:
- Network discovery
- Port scanning
- Service detection
- Banner grabbing
- CVE matching
"""

import asyncio
import ipaddress
import socket
import re
from dataclasses import dataclass, field
from datetime import datetime
from typing import Optional, List, Dict, Any, AsyncIterator
from enum import Enum
import logging

# Third-party imports (install with: pip install python-nmap aiohttp)
try:
    import nmap
    NMAP_AVAILABLE = True
except ImportError:
    NMAP_AVAILABLE = False
    
import aiohttp

logger = logging.getLogger(__name__)


# ============================================================================
# Data Classes
# ============================================================================

@dataclass
class PortResult:
    """Result of a port scan."""
    port: int
    protocol: str = "tcp"
    state: str = "unknown"
    service: Optional[str] = None
    product: Optional[str] = None
    version: Optional[str] = None
    extra_info: Optional[str] = None
    banner: Optional[str] = None
    cpe: Optional[str] = None


@dataclass
class HostResult:
    """Result of scanning a single host."""
    ip_address: str
    hostname: Optional[str] = None
    mac_address: Optional[str] = None
    state: str = "unknown"
    os_family: Optional[str] = None
    os_version: Optional[str] = None
    ports: List[PortResult] = field(default_factory=list)
    scan_time: float = 0.0


@dataclass
class ScanResult:
    """Complete scan result."""
    targets: List[str]
    hosts: List[HostResult] = field(default_factory=list)
    started_at: datetime = field(default_factory=datetime.utcnow)
    completed_at: Optional[datetime] = None
    errors: List[str] = field(default_factory=list)
    
    @property
    def duration(self) -> float:
        if self.completed_at:
            return (self.completed_at - self.started_at).total_seconds()
        return 0.0
    
    @property
    def total_hosts(self) -> int:
        return len(self.hosts)
    
    @property
    def total_open_ports(self) -> int:
        return sum(
            len([p for p in h.ports if p.state == "open"]) 
            for h in self.hosts
        )


@dataclass
class ScanConfig:
    """Configuration for a scan."""
    port_range: str = "1-1000"
    timing_template: int = 3  # nmap -T0 to -T5
    enable_service_detection: bool = True
    enable_os_detection: bool = False
    enable_script_scan: bool = False
    timeout_seconds: int = 300
    max_parallel_hosts: int = 50


# ============================================================================
# Scanner Classes
# ============================================================================

class PortScanner:
    """
    Port scanner with multiple backends (nmap, pure Python fallback).
    """
    
    def __init__(self, config: Optional[ScanConfig] = None):
        self.config = config or ScanConfig()
        self._nmap = None
        
        if NMAP_AVAILABLE:
            try:
                self._nmap = nmap.PortScanner()
                logger.info("Using nmap backend for port scanning")
            except Exception as e:
                logger.warning(f"Failed to initialize nmap: {e}")
    
    async def scan_host(self, target: str) -> HostResult:
        """Scan a single host."""
        if self._nmap:
            return await self._scan_with_nmap(target)
        return await self._scan_pure_python(target)
    
    async def scan_targets(
        self, 
        targets: List[str],
        progress_callback: Optional[callable] = None
    ) -> ScanResult:
        """Scan multiple targets with progress reporting."""
        result = ScanResult(targets=targets)
        
        # Expand CIDR notation
        all_hosts = []
        for target in targets:
            try:
                if "/" in target:
                    network = ipaddress.ip_network(target, strict=False)
                    all_hosts.extend(str(ip) for ip in network.hosts())
                else:
                    all_hosts.append(target)
            except ValueError as e:
                result.errors.append(f"Invalid target {target}: {e}")
        
        total = len(all_hosts)
        completed = 0
        
        # Scan in parallel with limit
        semaphore = asyncio.Semaphore(self.config.max_parallel_hosts)
        
        async def scan_with_semaphore(host: str) -> Optional[HostResult]:
            nonlocal completed
            async with semaphore:
                try:
                    host_result = await self.scan_host(host)
                    completed += 1
                    if progress_callback:
                        progress_callback(completed, total, host)
                    return host_result
                except Exception as e:
                    result.errors.append(f"Error scanning {host}: {e}")
                    completed += 1
                    return None
        
        tasks = [scan_with_semaphore(host) for host in all_hosts]
        scan_results = await asyncio.gather(*tasks)
        
        result.hosts = [r for r in scan_results if r and r.state == "up"]
        result.completed_at = datetime.utcnow()
        
        return result
    
    async def _scan_with_nmap(self, target: str) -> HostResult:
        """Scan using nmap backend."""
        result = HostResult(ip_address=target)
        
        # Build nmap arguments
        args = f"-T{self.config.timing_template}"
        if self.config.enable_service_detection:
            args += " -sV"
        if self.config.enable_os_detection:
            args += " -O"
        if self.config.enable_script_scan:
            args += " -sC"
        
        # Run nmap in executor to not block
        loop = asyncio.get_event_loop()
        try:
            await loop.run_in_executor(
                None,
                lambda: self._nmap.scan(
                    target, 
                    self.config.port_range, 
                    arguments=args
                )
            )
        except Exception as e:
            logger.error(f"Nmap scan failed for {target}: {e}")
            result.state = "error"
            return result
        
        # Parse results
        if target not in self._nmap.all_hosts():
            result.state = "down"
            return result
        
        host_data = self._nmap[target]
        result.state = host_data.state()
        
        # Hostname
        if 'hostnames' in host_data and host_data['hostnames']:
            result.hostname = host_data['hostnames'][0].get('name')
        
        # MAC address
        if 'addresses' in host_data and 'mac' in host_data['addresses']:
            result.mac_address = host_data['addresses']['mac']
        
        # OS detection
        if 'osmatch' in host_data and host_data['osmatch']:
            os_match = host_data['osmatch'][0]
            result.os_family = os_match.get('osclass', [{}])[0].get('osfamily')
            result.os_version = os_match.get('name')
        
        # Ports
        for proto in ['tcp', 'udp']:
            if proto in host_data:
                for port, port_data in host_data[proto].items():
                    port_result = PortResult(
                        port=port,
                        protocol=proto,
                        state=port_data.get('state', 'unknown'),
                        service=port_data.get('name'),
                        product=port_data.get('product'),
                        version=port_data.get('version'),
                        extra_info=port_data.get('extrainfo'),
                        cpe=port_data.get('cpe', '')
                    )
                    result.ports.append(port_result)
        
        return result
    
    async def _scan_pure_python(self, target: str) -> HostResult:
        """Fallback pure Python scanner (limited functionality)."""
        result = HostResult(ip_address=target)
        
        # Parse port range
        ports = self._parse_port_range(self.config.port_range)
        
        # Check if host is up (simple TCP connect to common ports)
        is_up = await self._is_host_up(target)
        if not is_up:
            result.state = "down"
            return result
        
        result.state = "up"
        
        # Resolve hostname
        try:
            result.hostname = socket.gethostbyaddr(target)[0]
        except socket.herror:
            pass
        
        # Scan ports
        open_ports = await self._scan_ports_async(target, ports)
        
        for port in open_ports:
            port_result = PortResult(port=port, protocol="tcp", state="open")
            
            # Try to grab banner and identify service
            if self.config.enable_service_detection:
                banner = await self._grab_banner(target, port)
                if banner:
                    port_result.banner = banner
                    port_result.service, port_result.product, port_result.version = \
                        self._identify_service(port, banner)
            
            result.ports.append(port_result)
        
        return result
    
    async def _is_host_up(self, target: str, timeout: float = 2.0) -> bool:
        """Check if host is reachable."""
        common_ports = [80, 443, 22, 21, 25, 8080]
        
        async def check_port(port: int) -> bool:
            try:
                _, writer = await asyncio.wait_for(
                    asyncio.open_connection(target, port),
                    timeout=timeout
                )
                writer.close()
                await writer.wait_closed()
                return True
            except:
                return False
        
        tasks = [check_port(port) for port in common_ports]
        results = await asyncio.gather(*tasks)
        return any(results)
    
    async def _scan_ports_async(
        self, 
        target: str, 
        ports: List[int],
        timeout: float = 1.0
    ) -> List[int]:
        """Async port scan."""
        open_ports = []
        
        async def check_port(port: int) -> Optional[int]:
            try:
                _, writer = await asyncio.wait_for(
                    asyncio.open_connection(target, port),
                    timeout=timeout
                )
                writer.close()
                await writer.wait_closed()
                return port
            except:
                return None
        
        # Scan in batches
        batch_size = 100
        for i in range(0, len(ports), batch_size):
            batch = ports[i:i + batch_size]
            tasks = [check_port(port) for port in batch]
            results = await asyncio.gather(*tasks)
            open_ports.extend([p for p in results if p is not None])
        
        return sorted(open_ports)
    
    async def _grab_banner(
        self, 
        target: str, 
        port: int, 
        timeout: float = 3.0
    ) -> Optional[str]:
        """Attempt to grab service banner."""
        try:
            reader, writer = await asyncio.wait_for(
                asyncio.open_connection(target, port),
                timeout=timeout
            )
            
            # Some services send banner immediately
            try:
                banner = await asyncio.wait_for(
                    reader.read(1024),
                    timeout=2.0
                )
                if banner:
                    writer.close()
                    await writer.wait_closed()
                    return banner.decode('utf-8', errors='ignore').strip()
            except asyncio.TimeoutError:
                pass
            
            # Try sending probe for HTTP
            if port in [80, 443, 8080, 8443]:
                writer.write(b"HEAD / HTTP/1.0\r\n\r\n")
                await writer.drain()
                try:
                    banner = await asyncio.wait_for(
                        reader.read(1024),
                        timeout=2.0
                    )
                    writer.close()
                    await writer.wait_closed()
                    return banner.decode('utf-8', errors='ignore').strip()
                except:
                    pass
            
            writer.close()
            await writer.wait_closed()
            
        except Exception as e:
            logger.debug(f"Banner grab failed for {target}:{port}: {e}")
        
        return None
    
    def _identify_service(
        self, 
        port: int, 
        banner: str
    ) -> tuple[Optional[str], Optional[str], Optional[str]]:
        """Identify service from port and banner."""
        service = None
        product = None
        version = None
        
        # Common port mappings
        port_services = {
            21: "ftp", 22: "ssh", 23: "telnet", 25: "smtp",
            53: "dns", 80: "http", 110: "pop3", 143: "imap",
            443: "https", 445: "smb", 993: "imaps", 995: "pop3s",
            3306: "mysql", 5432: "postgresql", 6379: "redis",
            27017: "mongodb", 8080: "http-proxy"
        }
        
        service = port_services.get(port)
        
        # Banner pattern matching
        patterns = [
            (r'SSH-[\d.]+-([\w.-]+)', 'ssh', 1),
            (r'Apache/([\d.]+)', 'apache', 1),
            (r'nginx/([\d.]+)', 'nginx', 1),
            (r'Microsoft-IIS/([\d.]+)', 'iis', 1),
            (r'OpenSSH_([\d.]+)', 'openssh', 1),
            (r'MySQL\s+([\d.]+)', 'mysql', 1),
            (r'PostgreSQL\s+([\d.]+)', 'postgresql', 1),
            (r'220.*FTP', 'ftp', None),
            (r'SMTP', 'smtp', None),
        ]
        
        for pattern, svc, ver_group in patterns:
            match = re.search(pattern, banner, re.IGNORECASE)
            if match:
                product = svc
                if ver_group:
                    version = match.group(ver_group)
                if not service:
                    service = svc
                break
        
        return service, product, version
    
    def _parse_port_range(self, port_range: str) -> List[int]:
        """Parse port range string like '1-1000,3306,8080-8090'."""
        ports = set()
        
        for part in port_range.split(','):
            part = part.strip()
            if '-' in part:
                start, end = part.split('-')
                ports.update(range(int(start), int(end) + 1))
            else:
                ports.add(int(part))
        
        return sorted(p for p in ports if 1 <= p <= 65535)


# ============================================================================
# CVE Matching Service
# ============================================================================

class CVEMatcher:
    """
    Match discovered services against known CVEs using NVD API.
    """
    
    NVD_API_BASE = "https://services.nvd.nist.gov/rest/json/cves/2.0"
    
    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key
        self._session: Optional[aiohttp.ClientSession] = None
    
    async def __aenter__(self):
        self._session = aiohttp.ClientSession()
        return self
    
    async def __aexit__(self, *args):
        if self._session:
            await self._session.close()
    
    async def search_by_cpe(
        self, 
        cpe: str, 
        limit: int = 20
    ) -> List[Dict[str, Any]]:
        """Search CVEs by CPE string."""
        if not self._session:
            self._session = aiohttp.ClientSession()
        
        params = {
            "cpeName": cpe,
            "resultsPerPage": limit
        }
        
        headers = {}
        if self.api_key:
            headers["apiKey"] = self.api_key
        
        try:
            async with self._session.get(
                self.NVD_API_BASE, 
                params=params, 
                headers=headers
            ) as response:
                if response.status == 200:
                    data = await response.json()
                    return self._parse_nvd_response(data)
                else:
                    logger.error(f"NVD API error: {response.status}")
                    return []
        except Exception as e:
            logger.error(f"CVE search failed: {e}")
            return []
    
    async def search_by_keyword(
        self, 
        keyword: str, 
        limit: int = 20
    ) -> List[Dict[str, Any]]:
        """Search CVEs by keyword."""
        if not self._session:
            self._session = aiohttp.ClientSession()
        
        params = {
            "keywordSearch": keyword,
            "resultsPerPage": limit
        }
        
        headers = {}
        if self.api_key:
            headers["apiKey"] = self.api_key
        
        try:
            async with self._session.get(
                self.NVD_API_BASE, 
                params=params, 
                headers=headers
            ) as response:
                if response.status == 200:
                    data = await response.json()
                    return self._parse_nvd_response(data)
                return []
        except Exception as e:
            logger.error(f"CVE search failed: {e}")
            return []
    
    def _parse_nvd_response(self, data: Dict) -> List[Dict[str, Any]]:
        """Parse NVD API response into simplified CVE records."""
        cves = []
        
        for item in data.get("vulnerabilities", []):
            cve_data = item.get("cve", {})
            
            # Extract CVSS scores
            cvss_v3 = None
            cvss_v2 = None
            
            metrics = cve_data.get("metrics", {})
            if "cvssMetricV31" in metrics:
                cvss_v3 = metrics["cvssMetricV31"][0]["cvssData"]["baseScore"]
            elif "cvssMetricV30" in metrics:
                cvss_v3 = metrics["cvssMetricV30"][0]["cvssData"]["baseScore"]
            if "cvssMetricV2" in metrics:
                cvss_v2 = metrics["cvssMetricV2"][0]["cvssData"]["baseScore"]
            
            # Extract description
            descriptions = cve_data.get("descriptions", [])
            description = next(
                (d["value"] for d in descriptions if d["lang"] == "en"),
                ""
            )
            
            cve = {
                "cve_id": cve_data.get("id"),
                "description": description,
                "cvss_v3_score": cvss_v3,
                "cvss_v2_score": cvss_v2,
                "published": cve_data.get("published"),
                "last_modified": cve_data.get("lastModified"),
                "references": [
                    ref["url"] for ref in cve_data.get("references", [])
                ]
            }
            
            cves.append(cve)
        
        return cves
    
    async def match_service(
        self, 
        service: PortResult
    ) -> List[Dict[str, Any]]:
        """Find CVEs matching a discovered service."""
        matches = []
        
        # Try CPE match first (most accurate)
        if service.cpe:
            matches = await self.search_by_cpe(service.cpe)
        
        # Fall back to keyword search
        if not matches and service.product and service.version:
            keyword = f"{service.product} {service.version}"
            matches = await self.search_by_keyword(keyword)
        
        return matches


# ============================================================================
# Main Scanner Orchestrator
# ============================================================================

class VulnerabilityScanner:
    """
    Main scanner class that orchestrates scanning and CVE matching.
    """
    
    def __init__(
        self, 
        config: Optional[ScanConfig] = None,
        nvd_api_key: Optional[str] = None
    ):
        self.config = config or ScanConfig()
        self.port_scanner = PortScanner(self.config)
        self.nvd_api_key = nvd_api_key
    
    async def scan(
        self, 
        targets: List[str],
        match_cves: bool = True,
        progress_callback: Optional[callable] = None
    ) -> Dict[str, Any]:
        """
        Perform complete vulnerability scan.
        
        Args:
            targets: List of IPs, hostnames, or CIDR ranges
            match_cves: Whether to look up CVEs for discovered services
            progress_callback: Callback for progress updates
        
        Returns:
            Complete scan results with vulnerabilities
        """
        # Phase 1: Port scanning
        logger.info(f"Starting scan of {len(targets)} target(s)")
        scan_result = await self.port_scanner.scan_targets(
            targets, 
            progress_callback
        )
        
        # Phase 2: CVE matching
        vulnerabilities = []
        if match_cves:
            async with CVEMatcher(self.nvd_api_key) as matcher:
                for host in scan_result.hosts:
                    for port in host.ports:
                        if port.state == "open" and (port.product or port.cpe):
                            cves = await matcher.match_service(port)
                            for cve in cves:
                                vulnerabilities.append({
                                    "host": host.ip_address,
                                    "port": port.port,
                                    "service": port.service,
                                    **cve
                                })
        
        return {
            "scan": {
                "targets": scan_result.targets,
                "started_at": scan_result.started_at.isoformat(),
                "completed_at": scan_result.completed_at.isoformat() if scan_result.completed_at else None,
                "duration_seconds": scan_result.duration,
                "total_hosts": scan_result.total_hosts,
                "total_open_ports": scan_result.total_open_ports,
                "errors": scan_result.errors
            },
            "hosts": [
                {
                    "ip_address": h.ip_address,
                    "hostname": h.hostname,
                    "mac_address": h.mac_address,
                    "os_family": h.os_family,
                    "os_version": h.os_version,
                    "state": h.state,
                    "ports": [
                        {
                            "port": p.port,
                            "protocol": p.protocol,
                            "state": p.state,
                            "service": p.service,
                            "product": p.product,
                            "version": p.version,
                            "banner": p.banner,
                            "cpe": p.cpe
                        }
                        for p in h.ports
                    ]
                }
                for h in scan_result.hosts
            ],
            "vulnerabilities": vulnerabilities
        }


# ============================================================================
# CLI Interface
# ============================================================================

async def main():
    """CLI entry point."""
    import argparse
    import json
    
    parser = argparse.ArgumentParser(description="Vulnerability Scanner")
    parser.add_argument("targets", nargs="+", help="Target IPs, hostnames, or CIDR ranges")
    parser.add_argument("-p", "--ports", default="1-1000", help="Port range to scan")
    parser.add_argument("-T", "--timing", type=int, default=3, help="Timing template (0-5)")
    parser.add_argument("--no-service", action="store_true", help="Disable service detection")
    parser.add_argument("--no-cve", action="store_true", help="Skip CVE matching")
    parser.add_argument("-o", "--output", help="Output file (JSON)")
    parser.add_argument("-v", "--verbose", action="store_true", help="Verbose output")
    
    args = parser.parse_args()
    
    if args.verbose:
        logging.basicConfig(level=logging.DEBUG)
    else:
        logging.basicConfig(level=logging.INFO)
    
    config = ScanConfig(
        port_range=args.ports,
        timing_template=args.timing,
        enable_service_detection=not args.no_service
    )
    
    scanner = VulnerabilityScanner(config)
    
    def progress(current, total, host):
        print(f"\rScanning: {current}/{total} hosts ({host})", end="", flush=True)
    
    results = await scanner.scan(
        args.targets,
        match_cves=not args.no_cve,
        progress_callback=progress
    )
    
    print()  # Newline after progress
    
    if args.output:
        with open(args.output, "w") as f:
            json.dump(results, f, indent=2)
        print(f"Results saved to {args.output}")
    else:
        print(json.dumps(results, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
