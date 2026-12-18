import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import ScrollReveal from '@/components/ScrollReveal'
import { getArticle } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ slug: string }> }

type Block = {
  type: 'p' | 'h2' | 'h3' | 'ul' | 'ol' | 'quote' | 'img' | string
  text?: string
  items?: string[]
  src?: string
  alt?: string
  caption?: string
}

// Minimal inline formatting: **bold** only. Everything else renders as plain text.
function inline(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**')
      ? <strong key={i}>{part.slice(2, -2)}</strong>
      : part
  )
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const article = await getArticle(slug)
  if (!article) return {}
  return {
    // Optional seo_title lets an article carry a keyword-led title tag
    // that differs from its on-page headline.
    // The root layout template already appends " — Todd Engineering".
    title: article.seo_title ? { absolute: article.seo_title } : article.title,
    description: article.seo_description,
    openGraph: article.cover_image_url ? { images: [article.cover_image_url] } : undefined,
  }
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params
  const article = await getArticle(slug)
  if (!article) notFound()

  const hero: string = article.cover_image_url ?? ''
  const category: string = article.tags?.[0] ?? 'News'
  const date: string = formatDate(article.published_at)
  const blocks: Block[] = Array.isArray(article.body) ? article.body : []

  return (
    <>
      {/* HERO */}
      <section className="art-hero">
        {hero && (
          <div
            className="art-hero-bg"
            style={{ backgroundImage: `url('${hero}')`, backgroundPosition: 'center' }}
          />
        )}
        <div className="art-hero-grad" />
        <div className="art-hero-content">
          <div className="art-cat">{category}</div>
          <h1 className="art-h1">{article.title}</h1>
          <p className="art-meta">{date} &nbsp;·&nbsp; Todd Engineering</p>
        </div>
      </section>

      {/* BODY */}
      <div className="art-body rv">
        {blocks.map((block, i) => {
          if (block.type === 'p') {
            // Auto-link hub navigation lines: "Question text — /news/slug"
            const linkMatch = block.text?.match(/^(.+?)\s[—–]\s(\/\S+)$/)
            if (linkMatch) {
              return (
                <p key={i} className="art-p">
                  <a href={linkMatch[2]} className="art-link">{linkMatch[1]}</a>
                </p>
              )
            }
            return <p key={i} className="art-p">{inline(block.text ?? '')}</p>
          }
          if (block.type === 'h2') return <h2 key={i} className="art-h2">{block.text}</h2>
          if (block.type === 'h3') return <h3 key={i} className="art-h3">{block.text}</h3>
          if (block.type === 'ul' || block.type === 'ol') {
            const Tag = block.type
            return (
              <Tag key={i} className="art-list">
                {(block.items ?? []).map((item, j) => <li key={j}>{inline(item)}</li>)}
              </Tag>
            )
          }
          if (block.type === 'quote') return (
            <div key={i} className="art-quote rv">
              <p className="art-quote-text">&ldquo;{block.text}&rdquo;</p>
              <p className="art-quote-attr">Todd Engineering customer</p>
            </div>
          )
          if (block.type === 'img' && block.src) return (
            <div key={i} className="art-img-full rv" style={{ margin: '40px 0' }}>
              <img src={block.src} alt={block.alt ?? block.caption ?? ''} loading="lazy"style={{ width: '100%', borderRadius: 8, display: 'block' }} />
              {block.caption && <p className="art-img-caption">{block.caption}</p>}
            </div>
          )
          return null
        })}
      </div>

      <ScrollReveal />
    </>
  )
}
