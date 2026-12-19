import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #195E4A 0%, #09241D 100%)",
        }}
      >
        <svg viewBox="0 0 180 180" width="180" height="180">
          <path
            d="M48 124V60c0-4 4-6 7-3l44 52V57"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="14"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M99 57c0-13 11-22 27-22 0 16-10 27-27 27"
            fill="none"
            stroke="#8BE0BA"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="129" cy="120" r="8" fill="#D89A4B" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
