import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

/** Hand a text file to the phone's own share sheet: save it, mail it, send it. */
export async function saveTextFile(name: string, text: string) {
  const f = new File(Paths.cache, name);
  f.create({ overwrite: true });
  f.write(text);
  await Sharing.shareAsync(f.uri, { mimeType: "text/csv", dialogTitle: name });
}
