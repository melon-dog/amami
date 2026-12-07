import { type Account } from "@amami/core";
import { useAccountDelegate } from "@amami/state";

import { ChangeDelegateNoticeModal } from "./ChangeDelegateNoticeModal";
import { NewDelegateNoticeModal } from "./NewDelegateNoticeModal";

export const NoticeModal = ({ account }: { account: Account }) => {
  const delegate = useAccountDelegate(account.address.pkh);

  if (delegate) {
    return <ChangeDelegateNoticeModal account={account} delegate={delegate} />;
  }
  return <NewDelegateNoticeModal account={account} />;
};
