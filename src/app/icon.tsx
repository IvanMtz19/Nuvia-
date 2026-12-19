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
          background:
            "linear-gradient(135deg, #217A5F 0%, #0F352B 52%, #081E18 100%)",
        }}
      >
        <svg viewBox="0 0 512 512" width="192" height="192">
          <path
            d="M138 358V176c0-18 22-26 34-12l114 136c10 12 28 5 28-11v-76"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="48"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M290 222c0-70 46-114 118-112-2 68-48 112-118 112Z"
            fill="#8BE0BA"
          />
          <path
            d="M312 202c22-22 46-44 74-70"
            fill="none"
            stroke="#0F352B"
            strokeOpacity="0.34"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <circle cx="358" cy="342" r="24" fill="#E2A452" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
