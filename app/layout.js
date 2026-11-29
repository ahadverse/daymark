import "./globals.css";

export const metadata = {
  title: "Daymark — Team task board",
  description: "A calm, shared space to keep your team's work moving.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
