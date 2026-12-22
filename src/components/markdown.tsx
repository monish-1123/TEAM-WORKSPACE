import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// react-markdown ignores raw HTML by default, so no sanitizer needed.
export function Markdown({ children }: { children: string }) {
  return (
    <div className="space-y-3 text-base leading-6 [&_a]:text-primary [&_a]:underline [&_code]:rounded [&_code]:bg-sunken [&_code]:px-1 [&_code]:font-mono [&_h1]:pt-4 [&_h1]:text-[30px] [&_h1]:font-semibold [&_h1]:leading-9 [&_h2]:pt-3 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:leading-[30px] [&_h3]:text-xl [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-sunken [&_pre]:p-3 [&_ul]:list-disc [&_ul]:pl-5">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a> }}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
