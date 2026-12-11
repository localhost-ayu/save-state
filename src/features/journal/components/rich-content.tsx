import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { BlockNode, InlineNode, JournalContent, Mark } from "../lib";

const STACK = "flex flex-col gap-[1lh]";

function applyMark(children: ReactNode, mark: Mark): ReactNode {
  switch (mark.type) {
    case "bold":
      return <strong>{children}</strong>;
    case "italic":
      return <em>{children}</em>;
    case "underline":
      return <u>{children}</u>;
    case "strike":
      return <s>{children}</s>;
    case "code":
      return <code className="font-label">{children}</code>;
    case "highlight":
      return <mark>{children}</mark>;
    case "spoiler":
      return (
        <span tabIndex={0} title="Spoiler" className="bg-current hover:bg-transparent focus:bg-transparent">
          {children}
        </span>
      );
    case "link":
      return (
        <a href={mark.attrs.href} target="_blank" rel="noopener noreferrer nofollow" className="underline">
          {children}
        </a>
      );
    default:
      return children;
  }
}

function Inline({ node }: { node: InlineNode }) {
  const base = node.type === "text" ? node.text : <br />;
  return <>{(node.marks ?? []).reduce(applyMark, base)}</>;
}

function Inlines({ nodes }: { nodes?: InlineNode[] }) {
  return nodes?.map((node, index) => <Inline key={index} node={node} />);
}

function Blocks({ nodes, className }: { nodes: BlockNode[]; className?: string }) {
  return (
    <div className={className ?? STACK}>
      {nodes.map((node, index) => (
        <Block key={index} node={node} />
      ))}
    </div>
  );
}

function Items({ nodes }: { nodes: BlockNode[] }) {
  return nodes.map((node, index) => <Block key={index} node={node} />);
}

function Block({ node }: { node: BlockNode }) {
  switch (node.type) {
    case "paragraph":
      return (
        <p>
          <Inlines nodes={node.content} />
        </p>
      );
    case "heading": {
      const Heading = node.attrs.level === 2 ? "h2" : "h3";
      return (
        <Heading className="font-medium">
          <Inlines nodes={node.content} />
        </Heading>
      );
    }
    case "codeBlock":
      return (
        <pre className="font-label whitespace-pre-wrap">
          <code>
            <Inlines nodes={node.content} />
          </code>
        </pre>
      );
    case "bulletList":
      return (
        <ul className="list-disc pl-5">
          <Items nodes={node.content} />
        </ul>
      );
    case "orderedList":
      return (
        <ol start={node.attrs?.start} className="list-decimal pl-5">
          <Items nodes={node.content} />
        </ol>
      );
    case "taskList":
      return (
        <ul className="flex flex-col">
          <Items nodes={node.content} />
        </ul>
      );
    case "listItem":
      return (
        <li>
          <Blocks nodes={node.content} />
        </li>
      );
    case "taskItem":
      return (
        <li className="flex gap-2">
          <input type="checkbox" checked={node.attrs.checked} readOnly disabled aria-label="Tarefa" />
          <Blocks nodes={node.content} />
        </li>
      );
    case "blockquote":
      return (
        <blockquote className="border-l border-border pl-3">
          <Blocks nodes={node.content} />
        </blockquote>
      );
    case "spoilerBlock":
      return (
        <details>
          <summary className="cursor-pointer text-muted">Spoiler</summary>
          <Blocks nodes={node.content} />
        </details>
      );
    case "horizontalRule":
      return <hr className="border-border" />;
    default:
      return null;
  }
}

export function RichContent({ content, className }: { content: JournalContent; className?: string }) {
  return <Blocks nodes={content.content} className={cn(STACK, className)} />;
}
