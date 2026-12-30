import { AccessToken } from "livekit-server-sdk";

export interface LiveKitConfigStatus {
  configured: boolean;
  serverUrl: string | null;
}

export function getLiveKitStatus(): LiveKitConfigStatus {
  const serverUrl = process.env.LIVEKIT_URL || process.env.NEXT_PUBLIC_LIVEKIT_URL || "";
  const apiKey = process.env.LIVEKIT_API_KEY || "";
  const apiSecret = process.env.LIVEKIT_API_SECRET || "";
  const configured = Boolean(serverUrl && apiKey && apiSecret);
  return {
    configured,
    serverUrl: configured ? serverUrl : null,
  };
}

export async function mintVoiceToken(params: {
  roomName: string;
  identity: string;
  displayName: string;
  canPublishData?: boolean;
  roleBadge: string;
}): Promise<{ token: string; serverUrl: string }> {
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  const serverUrl = process.env.LIVEKIT_URL || process.env.NEXT_PUBLIC_LIVEKIT_URL;

  if (!apiKey || !apiSecret || !serverUrl) {
    throw new Error("LiveKit Cloud environment variables are not configured.");
  }

  const at = new AccessToken(apiKey, apiSecret, {
    identity: params.identity,
    name: params.displayName,
    ttl: "2h",
    metadata: JSON.stringify({ roleBadge: params.roleBadge }),
  });

  at.addGrant({
    room: params.roomName,
    roomJoin: true,
    canSubscribe: true,
    canPublish: true,
    canPublishData: params.canPublishData ?? true,
  });

  const token = await at.toJwt();
  return { token, serverUrl };
}
