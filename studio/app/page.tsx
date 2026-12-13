// The home page is the lobby (components/lobby/lobby-page.tsx). Its title, description, canonical
// address, social card, verification tag and structured data are the ones the home page had before.
import { LobbyPage } from "@/components/lobby/lobby-page";
import { StructuredData } from "@/components/structured-data";
import { homeStructuredData } from "@/lib/structured-data";
import { homeDescription, homeTitle, pageMetadata } from "@/lib/seo";
import { lobbyReel } from "@/lib/lobby";
import { darkReady } from "@/lib/theme";

// done in dark (lib/theme.ts)
export const viewport = darkReady;

export const metadata = {
  ...pageMetadata({
    title: homeTitle,
    description: homeDescription,
    path: "/",
    isHome: true,
  }),
  verification: {
    google: "z5ygDnWRxRBTzWfwCkcrMsUliX8UO6nf_04bVVOgJlQ",
  },
};

export default function Home() {
  return (
    <>
      <StructuredData data={homeStructuredData(lobbyReel)} />
      <LobbyPage />
    </>
  );
}
