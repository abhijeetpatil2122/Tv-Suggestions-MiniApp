import { useEffect, useRef } from "react";
import lottie, { type AnimationItem } from "lottie-web";
import { ungzip } from "pako";

type TgsAnimationProps = {
  src: string;
  className?: string;
  loop?: boolean;
  autoplay?: boolean;
  label?: string;
};

/** Renders Telegram .tgs (gzip-compressed Lottie JSON) in a lightweight SVG renderer. */
export default function TgsAnimation({ src, className, loop = true, autoplay = true, label = "Animated sticker" }: TgsAnimationProps) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = container.current;
    if (!element || !src) return;
    const controller = new AbortController();
    let animation: AnimationItem | undefined;

    const render = async () => {
      try {
        const response = await fetch(src, { signal: controller.signal });
        if (!response.ok) throw new Error("Could not load animation");
        const bytes = new Uint8Array(await response.arrayBuffer());
        let jsonText: string;
        try {
          jsonText = new TextDecoder().decode(ungzip(bytes));
        } catch {
          jsonText = new TextDecoder().decode(bytes);
        }
        const animationData = JSON.parse(jsonText);
        if (controller.signal.aborted || !container.current) return;
        animation = lottie.loadAnimation({
          container: element,
          renderer: "svg",
          loop,
          autoplay,
          animationData,
          rendererSettings: { preserveAspectRatio: "xMidYMid meet", progressiveLoad: true },
        });
      } catch (error) {
        if (!controller.signal.aborted) console.warn("TGS animation unavailable", error);
      }
    };

    void render();
    return () => {
      controller.abort();
      animation?.destroy();
      if (element) element.innerHTML = "";
    };
  }, [src, loop, autoplay]);

  return <div ref={container} className={className ? `tgs-animation ${className}` : "tgs-animation"} role="img" aria-label={label} />;
}
