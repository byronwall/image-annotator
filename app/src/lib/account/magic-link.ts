import { createMagicLink, upsertUserByEmail } from "./store";

const ORIGIN = "http://localhost";

/**
 * A path on this site, or undefined. The URL parser decides, because browsers
 * read more than "//host" as another site: a backslash or a tab works too.
 */
export const isSafeNextPath = (value: string | undefined) =>
  value?.startsWith("/") &&
  URL.canParse(value, ORIGIN) &&
  new URL(value, ORIGIN).origin === ORIGIN
    ? value
    : undefined;

export const createSignInLink = async (input: {
  email: string;
  baseUrl: string;
  expiresInMs?: number;
  nextPath?: string;
}) => {
  const user = await upsertUserByEmail(input.email);
  const { token, link } = await createMagicLink(
    user.id,
    user.email,
    isSafeNextPath(input.nextPath),
    input.expiresInMs,
  );
  const url = new URL("/api/auth/consume-magic-link", input.baseUrl);
  url.searchParams.set("token", token);
  return { user, link, url: url.toString() };
};
