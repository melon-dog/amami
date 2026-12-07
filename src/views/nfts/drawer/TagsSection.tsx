import { type NFTBalance } from "@amami/core";

export const TagsSection = ({ nft }: { nft: NFTBalance }) => {
  const tags = nft.metadata.tags;
  if (!tags || tags.length === 0) {
    return null;
  }
  return (
    <div className="mbs-5 flex flex-wrap gap-2" data-testid="tags-section">
      {tags.map(tag => (
        <div className="rounded-lg bg-gray-600 px-2 py-0.75" key={tag}>
          <p className="text-gray-400" data-testid="nft-tag">
            {tag}
          </p>
        </div>
      ))}
    </div>
  );
};
