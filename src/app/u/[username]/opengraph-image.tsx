import { getPublicProfile } from "@/features/profile/queries";
import { profileImage } from "@/features/profile/share-image";
import { OG_SIZE } from "@/features/wrapped/share";

export const alt = "Perfil no Save State";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const data = await getPublicProfile(username);
  // The owner can read a private profile; the shared image must never show it.
  return profileImage(data?.profile.is_public ? data : null);
}
