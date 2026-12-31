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
  const route = (await params).path?.[0] ?? 'welcome';
  const user = await getCurrentUser();
  if (!['welcome', 'login', 'registration'].includes(route) && !user)
    redirect('/login');
  if (user && ['welcome', 'login', 'registration'].includes(route))
    redirect('/home');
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
    handoff = { title: product.title, analysisId };
  }
  return (
    <App
      route={route}
      handoff={handoff}
      initialUser={JSON.parse(JSON.stringify(user))}
    />
  );
}
