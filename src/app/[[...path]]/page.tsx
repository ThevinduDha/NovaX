import { getPublishedListing } from '@/lib/listings';
import { getCurrentUser } from '@/lib/auth';
import { getAnalysedProduct } from '@/lib/products';
import { z } from 'zod';
import { notFound, redirect } from 'next/navigation';
import App from '@/components/App';
export const dynamic = 'force-dynamic';
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<{ analysisId?: string | string[] }>;
}) {
  const path = (await params).path ?? [];
  const route = path[0] ?? 'welcome';
  const user = await getCurrentUser();
  if (!['welcome', 'login', 'registration'].includes(route) && !user)
    redirect('/login');
  if (user && ['welcome', 'login', 'registration'].includes(route))
    redirect('/home');
  let listing;
  const orderId = route === 'orders' && path.length > 1 ? path[1] : undefined;
  if (route === 'm' || (route === 'listings' && path.length > 1)) {
    const preview = route === 'm';
    const id = path[preview ? 2 : 1];
    if (
      user?.role !== 'PRODUCER' ||
      path.length !== (preview ? 3 : 2) ||
      !z.string().uuid().safeParse(id).success
    )
      notFound();
    listing = await getPublishedListing(
      id,
      preview ? path[1] : undefined,
    ).catch((e) => {
      if (e.message === 'notFound') notFound();
      throw e;
    });
  }
  let handoff;
  if (route === 'improvements') {
    const productId = (await params).path?.[1];
    const analysisId = (await searchParams).analysisId;
    if (
      user?.role !== 'PRODUCER' ||
      typeof analysisId !== 'string' ||
      !z.string().uuid().safeParse(analysisId).success
    )
      notFound();
    const product = await getAnalysedProduct({ analysisId }).catch((error) => {
      if (error.message === 'notFound') notFound();
      throw error;
    });
    if (product.productId !== productId) notFound();
    handoff = { productId: product.productId, analysisId };
  }
  return (
    <App
      route={route}
      handoff={handoff}
      listing={listing}
    initialUser={JSON.parse(JSON.stringify(user))}
    orderId={orderId}
    />
  );
}
