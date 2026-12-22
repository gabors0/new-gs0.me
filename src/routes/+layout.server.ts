import { getCloudCover } from '$lib/server/weather';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ request }) => ({
    now: Date.now(),
    // Set by Vercel from the visitor's IP. The browser corrects it after hydration.
    timeZone: request.headers.get('x-vercel-ip-timezone') ?? 'Europe/Budapest',
    cloudCover: await getCloudCover(),
});
