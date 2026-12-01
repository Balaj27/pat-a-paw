import { notFound } from 'next/navigation';
import { getPage, readPageMarkup, sitePaths } from '../../lib/reference-pages';
import SiteInteractions from '../site-interactions';

export const dynamicParams = false;

export function generateStaticParams() {
  return sitePaths.map((pathname) => ({ slug: pathname.split('/').filter(Boolean) }));
}

export async function generateMetadata({ params }) {
  const page = getPage((await params).slug);
  if (!page) return {};
  return {
    title: page.title,
    description: page.description,
    icons: page.icon ? { icon: page.icon, apple: page.icon } : undefined,
  };
}

export default async function SitePage({ params }) {
  const page = getPage((await params).slug);
  if (!page) notFound();

  const markup = await readPageMarkup(page);
  return (
    <>
      <link rel="stylesheet" href={page.fontCss} precedence="reference-fonts" />
      <link rel="stylesheet" href={page.css} precedence="reference-layout" />
      <SiteInteractions markup={markup} />
    </>
  );
}
