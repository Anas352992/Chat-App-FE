
import StoreProvider from "./redux/Provider";
import SessionProvider from "./redux/RefreshProvider";
import "./globals.css";

export const metadata = {
  title: "Chat App",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <StoreProvider>
          <SessionProvider>{children}</SessionProvider>
        </StoreProvider>
      </body>
    </html>
  );
}