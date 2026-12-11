import { type NFTBalance } from "@amami/core";

export const TagsSection = ({ nft }: { nft: NFTBalance }) => {
  const tags = nft.metadata.tags;
  if (!tags || tags.length === 0) {
    return null;
  }
  return (
    <div className="mbs-5 flex flex-wrap gap-2" data-testid="tags-section">
      {tags.map(tag => (
        <div className="rounded-md bg-gray-800 px-2 py-1" key={tag}>
          <p className="text-xs text-gray-300" data-testid="nft-tag">
            {tag}
          </p>
        </div>
      ))}
    </div>
  );
};
