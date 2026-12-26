import { renderToReactElement } from "@tiptap/static-renderer/pm/react";
import { parseChart } from "@/lib/chart";
import { extensions, type JSONContent, type PageFile } from "@/lib/page-doc";
import { BarChart } from "./bar-chart";
import { FileCard } from "./file-card";
import { docClass } from "./markdown";

/** A saved page, without the editor. `doc` must have passed checkDoc (page-store.ts). */
export function RichText({ doc }: { doc: JSONContent }) {
  return (
    <div className={`${docClass} overflow-x-auto break-words whitespace-pre-wrap [&_p:empty]:min-h-[1lh]`}>
      {renderToReactElement({
        extensions, content: doc,
        options: {
          nodeMapping: {
            file: ({ node }) => <FileCard file={node.attrs as PageFile} />,
            codeBlock: ({ node }) => node.attrs.language === "chart" ? <BarChart data={parseChart(node.textContent)} /> : <pre><code>{node.textContent}</code></pre>,
            taskItem: ({ node, children }) => <li><input type="checkbox" checked={node.attrs.checked} disabled aria-label={node.firstChild?.textContent || "To do"} /><div>{children}</div></li>,
          },
        },
      })}
    </div>
  );
}
