// Draw only from game state. Send one wall at a time, so the main thread
// can upload each sheet while the player waits for the bus.
import { drawing } from "./ward-art.js?v=43";

self.onmessage = async ({ data: { address, signature } }) => {
  try {
    self.fonts.add(await new FontFace("Hand", "url(./note.woff)").load());
    for (let side = 0; side < 4; side++) {
      const map = drawing(signature, address, side);
      const bitmap = map.image.transferToImageBitmap();
      self.postMessage({ side, bitmap }, [bitmap]);
    }
  } catch {
    self.postMessage({ fallback: true });
  } finally {
    signature?.close();
    self.close();
  }
};
