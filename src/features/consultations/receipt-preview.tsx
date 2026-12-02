import { Text } from "@/lib/i18n/workspace-text";
import Image from "next/image";

export function ReceiptPreview({ id, mime }: { id: string; mime: string }) {
  const download = `/api/case-files/${id}`;
  if (mime !== "image/webp") {
    return (
      <div className="receipt-links">
        <a href={`${download}?preview=1`} target="_blank" rel="noopener noreferrer" className="text-link">
          <Text>{"View receipt PDF"}</Text>
        </a>
        <a href={download} className="text-link">
          <Text>{"Download receipt PDF"}</Text>
        </a>
      </div>
    );
  }
  const preview = `${download}?preview=1`;
  return (
    <div className="receipt-preview">
      <Image src={preview} alt="Uploaded payment receipt" width={720} height={780} unoptimized />
      <div className="receipt-links">
        <a href={preview} target="_blank" rel="noopener" className="text-link">
          <Text>{"Open receipt in a new tab"}</Text>
        </a>
        <a href={download} className="text-link">
          <Text>{"Download receipt"}</Text>
        </a>
      </div>
    </div>
  );
}
