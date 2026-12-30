import type { Metadata } from "next";
import { DiscordVoiceServer } from "@/components/discord-voice-server";

export const metadata: Metadata = {
  title: "Voice & Chat Server — Find Team, Custom IDP & Squad Rooms",
  description:
    "Discord-style Free Fire community voice and chat server with Find Team, Custom IDP, and player-created Duo / Trio / Squad rooms.",
};

export default function VoiceHubPage() {
  return <DiscordVoiceServer />;
}
