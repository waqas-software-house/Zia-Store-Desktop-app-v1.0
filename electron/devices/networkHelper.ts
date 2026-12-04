// electron/devices/networkHelper.ts - Smart LAN IP detection prioritizing Wi-Fi & physical Ethernet
import os from 'os';

export interface NetworkInterfaceInfo {
  name: string;
  ip: string;
  isRecommended: boolean;
  type: 'wifi' | 'ethernet' | 'virtual' | 'other';
}

export function getNetworkInfo(): { primaryIp: string; allIps: NetworkInterfaceInfo[] } {
  const nets = os.networkInterfaces();
  const physicalList: NetworkInterfaceInfo[] = [];
  const otherList: NetworkInterfaceInfo[] = [];

  for (const [name, iface] of Object.entries(nets)) {
    if (!iface) continue;
    const lowerName = name.toLowerCase();

    // Check if virtual
    const isVirtual = /vmnet|vmware|virtual|vbox|veth|wsl|loopback|docker|hyper-v|tap|teredo|pseudo/i.test(lowerName);

    for (const net of iface) {
      if (net.family === 'IPv4' && !net.internal && net.address && net.address !== '127.0.0.1') {
        const isWifi = /wi-?fi|wireless|wlan|802\.11/i.test(lowerName);
        const isEthernet = /ethernet|lan|local area|eth\d|en\d/i.test(lowerName);

        const type: NetworkInterfaceInfo['type'] = isVirtual ? 'virtual' : isWifi ? 'wifi' : isEthernet ? 'ethernet' : 'other';

        const item: NetworkInterfaceInfo = {
          name,
          ip: net.address,
          isRecommended: false,
          type,
        };

        if (isVirtual) {
          otherList.push(item);
        } else {
          physicalList.push(item);
        }
      }
    }
  }

  // Sort physical list: Wi-Fi first, then Ethernet, then other
  physicalList.sort((a, b) => {
    if (a.type === 'wifi' && b.type !== 'wifi') return -1;
    if (b.type === 'wifi' && a.type !== 'wifi') return 1;
    if (a.type === 'ethernet' && b.type !== 'ethernet') return -1;
    if (b.type === 'ethernet' && a.type !== 'ethernet') return 1;
    return 0;
  });

  const combined = [...physicalList, ...otherList];

  if (combined.length > 0) {
    // Top physical interface is recommended
    combined[0].isRecommended = true;
    return {
      primaryIp: combined[0].ip,
      allIps: combined,
    };
  }

  return {
    primaryIp: '127.0.0.1',
    allIps: [{ name: 'Localhost', ip: '127.0.0.1', isRecommended: true, type: 'other' }],
  };
}
