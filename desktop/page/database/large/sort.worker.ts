// SPDX-License-Identifier: Apache-2.0

import { sortOrder, type SortJob } from "./sortcore";

interface Msg extends SortJob {
  id: number;
}

self.onmessage = (e: MessageEvent<Msg>) => {
  const { id } = e.data;
  const order = sortOrder(e.data, (p) => (self as unknown as Worker).postMessage({ id, p }));
  (self as unknown as Worker).postMessage({ id, order }, [order.buffer]);
};
