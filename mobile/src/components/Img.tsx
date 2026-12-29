import { Image as ExpoImage, type ImageProps as ExpoProps } from "expo-image";
import { useEffect, useRef, useState } from "react";
import { Platform, View, type ImageSourcePropType, type ImageStyle, type StyleProp, type ViewStyle } from "react-native";

type Props = Omit<ExpoProps, "source" | "style" | "contentFit" | "resizeMode"> & {
  source: ImageSourcePropType;
  style?: StyleProp<ImageStyle>;
  resizeMode?: "cover" | "contain" | "stretch" | "center";
  /** the first photo on a screen: don't wait */
  eager?: boolean;
};

const FIT = { cover: "cover", contain: "contain", stretch: "fill", center: "none" } as const;

/**
 * Every photo in the app. Photos from the internet are kept on the phone after
 * the first look, big ones are shrunk to the size they're shown at, and in the
 * browser version the ones further down wait until you scroll near them.
 */
const WEB = Platform.OS === "web" && typeof IntersectionObserver !== "undefined";

/** Browser only: true once the photo's place is within about half a screen. Browsers' own lazy loading starts three screens early. */
function useNear(skip: boolean) {
  const ref = useRef<View>(null);
  const [near, setNear] = useState(skip);
  useEffect(() => {
    if (near || !ref.current) return;
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); setNear(true); } }, { rootMargin: "450px", scrollMargin: "450px" } as IntersectionObserverInit);
    io.observe(ref.current as unknown as Element);
    return () => io.disconnect();
  }, [near]);
  return { ref, near };
}

export function Image({ resizeMode = "cover", eager, style, source, ...rest }: Props) {
  const { ref, near } = useNear(!WEB || !!eager);
  if (!near) return <View ref={ref} style={style as StyleProp<ViewStyle>} />;
  return (
    <ExpoImage
      {...rest}
      source={source as ExpoProps["source"]}
      style={style as ExpoProps["style"]}
      contentFit={FIT[resizeMode]}
      cachePolicy="memory-disk"
      loading="eager"
      priority={eager ? "high" : "normal"}
      responsivePolicy="static"
    />
  );
}
