import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";

export default {
  // 修复：确保 Tailwind 扫描 index.html 和 src 目录下的所有相关文件以生成样式
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        cyan: {
          50: "#f5f3ff",
          100: "#ede9fe",
          200: "#ddd6fe",
          300: "#c4b5fd",
          400: "#a78bfa",
          500: "#8b5cf6",
          600: "#7c3aed",
          700: "#6d28d9",
          800: "#5b21b6",
          900: "#4c1d95",
          950: "#2e1065",
        },
        blue: {
          50: "#eff4ff",
          100: "#dbe7fe",
          200: "#bfd3fe",
          300: "#93b4fd",
          400: "#608afa",
          500: "#3b62f1",
          600: "#2546e5",
          700: "#1d35c8",
          800: "#1e2f9f",
          900: "#1e2c7d",
          950: "#171d4c",
        },
        slate: {
          50: "#f8fafc",
          100: "#f1f5f9",
          200: "#e2e8f0",
          300: "#cbd5e1",
          400: "#94a3b8",
          500: "#64748b",
          600: "#475569",
          700: "#334155",
          800: "#1e293b",
          900: "#0f172a",
          950: "#020617",
        },
      },
    },
  },
  plugins: [
    // 迁移自 Remix 项目，用于邮件详情页面的文章样式
    typography,
  ],
} satisfies Config;
