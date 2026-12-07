import { createWebCryptoSecrets } from "../adapters/webCryptoSecrets.js";
import { API_TOKEN_PATTERN } from "../application/api/api.constants.js";
import { AndonError, UnauthorisedError } from "../errors/andonError.js";
import { errorResponse } from "../http/httpResponses.js";
import { bearerToken } from "../http/requestBody.js";
import { readDeploymentConfiguration, type AndonEnvironment } from "./andonEnvironment.js";
import {
  API_PATH_PREFIX,
  FOUND_REDIRECT_STATUS,
  MOVED_PERMANENTLY_STATUS,
  NOT_FOUND_STATUS,
  OLD_ADMIN_PATHS,
  TEAM_OBJECT_NAME,
  TEAM_PATH_PREFIXES,
  WEB_APP_PAGES,
} from "./runtime.constants.js";

export { TeamObject } from "./teamObject.js";

const routeWorkerRequest = async (request: Request, environment: AndonEnvironment): Promise<Response> => {
  const url = new URL(request.url);
  switch (url.pathname) {
    case "/health":
      return new Response("ok");
    case "/download":
      return redirectToDownload(environment);
    default:
      return routeResourceRequest(request, url, environment);
  }
};

/** Files in web/dist are served before the Worker runs; what reaches here is the API or a page of the web app. */
const routeResourceRequest = async (request: Request, url: URL, environment: AndonEnvironment): Promise<Response> => {
  const isWebAppPage = WEB_APP_PAGES.some((page) => page === url.pathname);
  if (isWebAppPage) return environment.ASSETS.fetch(new Request(new URL("/", url), request));

  const isOldAdminPage = OLD_ADMIN_PATHS.some((path) => path === url.pathname);
  if (isOldAdminPage) return Response.redirect(new URL("/team", url).toString(), MOVED_PERMANENTLY_STATUS);

  if (url.pathname.startsWith(API_PATH_PREFIX)) return routeApiRequest(request, environment);

  const isTeamPath = TEAM_PATH_PREFIXES.some((prefix) => url.pathname.startsWith(prefix));
  if (!isTeamPath) return new Response("Not found", { status: NOT_FOUND_STATUS });

  return forwardToTeam(request, environment);
};

/** Everything runs in one Durable Object, so floods stop here: a malformed token is refused, and each token gets a
 * share of requests per minute (wrangler.toml's [[ratelimits]]), keyed by its hash so the token itself isn't sent on. */
const routeApiRequest = async (request: Request, environment: AndonEnvironment): Promise<Response> => {
  const token = bearerToken(request);
  const isWellFormed = token !== null && API_TOKEN_PATTERN.test(token);
  if (!isWellFormed) return errorResponse(new UnauthorisedError());

  const limiter = environment.API_TOKEN_LIMITER;
  if (limiter === undefined) return forwardToTeam(request, environment);
  const outcome = await limiter.limit({ key: await createWebCryptoSecrets().hash(token) });
  if (!outcome.success) return errorResponse(new AndonError("rate-limited", "Too many requests with this token. Wait a minute and try again."));
  return forwardToTeam(request, environment);
};

const forwardToTeam = async (request: Request, environment: AndonEnvironment): Promise<Response> =>
  environment.TEAM.get(environment.TEAM.idFromName(TEAM_OBJECT_NAME)).fetch(request);

const redirectToDownload = (environment: AndonEnvironment): Response => {
  const downloadUrl = readDeploymentConfiguration(environment).downloadUrl;
  if (downloadUrl === null) return new Response("Downloads aren't configured yet.", { status: NOT_FOUND_STATUS });
  return Response.redirect(downloadUrl, FOUND_REDIRECT_STATUS);
};

// oxlint-disable-next-line import/no-default-export -- Cloudflare Workers load the module's default export as the fetch handler.
export default {
  fetch: routeWorkerRequest,
} satisfies ExportedHandler<AndonEnvironment>;
