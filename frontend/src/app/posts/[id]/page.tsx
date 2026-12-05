import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { format } from "date-fns";

export const dynamic = "force-dynamic";

export default async function PostPage({ params }: { params: { id: string } }) {
  const post = await prisma.post.findUnique({ where: { id: params.id, published: true } });

  if (!post) notFound();

  const paragraphs = post.content.split(/\n\n+/).filter(Boolean);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <Link href="/" className="text-muted text-sm hover:text-white transition-colors mb-6 inline-block">
        ← Back to Home
      </Link>

      {post.imageUrl && (
        <img
          src={post.imageUrl}
          alt={post.title}
          className="w-full h-64 object-cover rounded-lg mb-6"
        />
      )}

      <h1 className="font-heading font-black text-white text-4xl mb-2 leading-tight">
        {post.title}
      </h1>

      <p className="text-muted text-sm mb-8 pb-8 border-b border-[#1e2230]">
        {post.authorName} &middot; {format(new Date(post.createdAt), "MMM d, yyyy")}
      </p>

      {post.videoUrl && (
        <div className="aspect-video mb-8 rounded-lg overflow-hidden">
          <iframe
            src={post.videoUrl}
            title={post.title}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      )}

      <div>
        {paragraphs.map((chunk, i) => (
          <p key={i} className="text-[#d0d0d0] text-base font-body leading-relaxed mb-4">
            {chunk}
          </p>
        ))}
      </div>
    </div>
  );
}
