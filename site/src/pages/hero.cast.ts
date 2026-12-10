import { serializeCast } from '@casoon/castwright';
import { siteDemo } from '../demos';

// The start pages' hero cast as a file, loaded by the player through `src`:
// an inline JSON script would be a second script of the page's own, and the
// theme's check allows the player module alone (casoonPagesCheck.allowScript).
export function GET(): Response {
  return new Response(serializeCast(siteDemo('hero').cast));
}
