import { ImageResponse } from "next/og";

export const alt = "Pixel Paradise AI Studio — Turn one script into an animated video";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "72px",
          backgroundColor: "#07091a",
          backgroundImage:
            "linear-gradient(135deg, rgba(124,58,237,0.42) 0%, rgba(7,9,26,1) 52%, rgba(6,182,212,0.32) 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 22,
            letterSpacing: 4,
            color: "#67e8f9",
            marginBottom: 20,
            fontWeight: 700,
          }}
        >
          PIXEL PARADISE AI STUDIO
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 62,
            fontWeight: 900,
            lineHeight: 1.08,
            maxWidth: 960,
            marginBottom: 24,
          }}
        >
          Turn one script into an animated video.
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 28,
            color: "#cbd5e1",
          }}
        >
          Free mode - English and Telugu voices - Family-safe - MP4 export
        </div>
      </div>
    ),
    { ...size }
  );
}
