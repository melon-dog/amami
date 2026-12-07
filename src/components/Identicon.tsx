import { ReactIdenticon, hashString } from "@amami/components";
import { type Address, type RawPkh } from "@amami/tezos";
import { useMemo, useState } from "react";

import { useObjktLogo } from "../providers/ObjktLogosProvider";
import { getObjktAvatarUrl } from "../utils/objkt";

export const color = (address: RawPkh) => `#${hashString(address).slice(0, 6)}`;

const ICON_CLASSES = "z-3 block shrink-0 rounded-sm";

type IdenticonImageProps = {
  pkh: RawPkh;
  identiconSize: number;
  customLogo?: string | null;
};

const IdenticonImage = ({ pkh, identiconSize, customLogo }: IdenticonImageProps) => {
  const [failedSources, setFailedSources] = useState<string[]>([]);

  const sources = useMemo(() => {
    const values = customLogo
      ? [customLogo, getObjktAvatarUrl(pkh)]
      : [getObjktAvatarUrl(pkh)];

    return [...new Set(values)];
  }, [customLogo, pkh]);

  const src = sources.find(source => !failedSources.includes(source));

  if (!src) {
    return (
      <ReactIdenticon
        background="white"
        className={ICON_CLASSES}
        data-testid="identicon"
        size={identiconSize}
        string={pkh}
      />
    );
  }

  return (
    <img
      alt=""
      className={`
        ${ICON_CLASSES}
        object-cover
      `}
      data-testid="identicon"
      decoding="async"
      draggable={false}
      loading="lazy"
      onError={() => setFailedSources(previous => [...previous, src])}
      referrerPolicy="no-referrer"
      src={src}
      style={{ width: identiconSize, height: identiconSize }}
    />
  );
};

export const Identicon = ({
  address,
  identiconSize,
}: {
  address: Address;
  identiconSize: number;
}) => {
  const customLogo = useObjktLogo(address.pkh);

  return (
    <IdenticonImage
      key={address.pkh}
      customLogo={customLogo}
      identiconSize={identiconSize}
      pkh={address.pkh}
    />
  );
};
