import { ImageResponse } from "next/og";

export const size = { width: 192, height: 192 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 44,
          background: "linear-gradient(135deg, #195E4A 0%, #09241D 100%)",
        }}
      >
        <svg viewBox="0 0 192 192" width="192" height="192">
          <path
            d="M52 132V64c0-4 4-6 7-3l46 55V61"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="15"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M105 61c0-14 12-24 29-24 0 17-10 29-29 29"
            fill="none"
            stroke="#8BE0BA"
            strokeWidth="13"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="137" cy="128" r="8.5" fill="#D89A4B" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
