export const buildNaverMapUrl = (lat: number, lng: number, zoom = 18) =>
    `https://map.naver.com/v5/?c=${lng},${lat},${zoom},0,0,0,dh`;
  
  export const openExternalNaverMap = async (lat: number, lng: number) => {
    const { Linking, Platform } = await import("react-native");
    const appUrl = `nmap://place?lat=${lat}&lng=${lng}&name=&appname=com.smartgauge.mvp`;
    const webUrl = buildNaverMapUrl(lat, lng);
    const canOpen = await Linking.canOpenURL(appUrl);
    return Linking.openURL(canOpen ? appUrl : webUrl);
  };
  