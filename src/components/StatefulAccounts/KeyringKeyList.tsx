import { Button } from "@amami/components";
import { type Keyring } from "@amami/pq-crypto";

import { CopyableText } from "../CopyableText";

export const KeyringKeyList = ({
  keyring,
  onRequestRemove,
  isDisabled = false,
}: {
  keyring: Keyring;
  onRequestRemove: (keyName: string) => void;
  isDisabled?: boolean;
}) => (
  <div className="flex flex-col gap-3" data-testid="keyring-key-list">
    {keyring.keys.map(key => (
      <div
        className="rounded-md border border-gray-700 bg-gray-800/60 p-3"
        data-testid={`keyring-key-${key.name}`}
        key={key.name}
      >
        <div className="flex items-center justify-between gap-2">
          <p className="m-0 text-sm font-semibold text-gray-100">
            {key.name}
            {(key.name === "default" || key.name === "rescue_key") && (
              <span className="ms-2 rounded-sm border border-gray-500 px-1 text-[10px] text-gray-400 uppercase">
                {key.name === "default" ? "default" : "rescue"}
              </span>
            )}
          </p>
          {key.name !== "default" && key.name !== "rescue_key" && (
            <Button
              data-testid={`remove-keyring-key-${key.name}`}
              disabled={isDisabled}
              onClick={() => onRequestRemove(key.name)}
              size="xs"
              variant="outline"
            >
              Remove
            </Button>
          )}
        </div>
        <p className="mbs-1 mb-0 text-xs text-gray-400">{key.scheme}</p>
        <CopyableText
          copyAriaLabel={`Copy public key of ${key.name}`}
          copyValue={key.publicKey}
          displayText={key.publicKey}
          textClassName="font-mono text-xs break-all"
        />
      </div>
    ))}
  </div>
);
