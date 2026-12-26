import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { parseChart } from "@/lib/chart";
import { BarChart } from "./bar-chart";

// the look of written text, shared with pages (rich-text.tsx) and their editor
export const docClass = "space-y-3 text-base leading-6 [&_a]:text-link [&_a]:underline [&_code]:rounded [&_code]:bg-sunken [&_code]:px-1 [&_code]:font-mono [&_h1]:pt-4 [&_h1]:text-[30px] [&_h1]:font-semibold [&_h1]:leading-9 [&_h2]:pt-3 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:leading-[30px] [&_h3]:text-xl [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-sunken [&_pre]:p-3 [&_ul]:list-disc [&_ul]:pl-5 [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-border [&_td]:px-2 [&_th]:border [&_th]:border-border [&_th]:px-2 [&_th]:text-left [&_hr]:border-border";

// react-markdown ignores raw HTML by default, so no sanitizer needed.
export function Markdown({ children }: { children: string }) {
  return (
    <div className={docClass}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
        a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>,
        pre: ({ node, children }) => {
          const code = node?.children[0];
          if (code?.type === "element" && String(code.properties.className).includes("language-chart")) {
            const body = code.children[0];
            return <BarChart data={parseChart(body?.type === "text" ? body.value : "")} />;
          }
          return <pre>{children}</pre>;
        },
      }}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
