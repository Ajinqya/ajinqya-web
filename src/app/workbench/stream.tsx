import { replyLabel } from "./threads";
import { PostCard } from "./post-preview";
import type { PostPreview } from "@/lib/social-post";
import type { Suggestion } from "./thoughts";
import { Fragment, useMemo, type ReactNode } from "react";
import type { JSONContent } from "@tiptap/react";
import { Icon } from "@/components/ui/icon";
import { Button } from "./button";
import { Tooltip } from "./controls";
import { clusterMessages, created, spaceOf, streamDays } from "./entry-views";
import type { Entry } from "./store";
import s from "./workspace.module.css";

function dayLabel(date: Date) {
  const today = new Date();
  if (date.toDateString() === today.toDateString()) return "Today";
  today.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Yesterday";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function MessageText({ body }: { body: string }) {
  return (
    <p>
      {body.split(/(https?:\/\/\S+)/gi).map((part, index) =>
        index % 2 ? (
          <a key={index} href={part} target="_blank" rel="noreferrer">
            {part}
          </a>
        ) : (
          part
        ),
      )}
    </p>
  );
}

function jump(id: string) {
  const message = document.getElementById("message-" + id);
  if (!message) return;
  message.focus({ preventScroll: true });
  message.scrollIntoView({
    block: "center",
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
  });
}

// A read-only message should not mount an editor for every thought in history.
function RichText({ node }: { node: JSONContent }) {
  const children = node.content?.map((child, index) => (
    <RichText node={child} key={index} />
  ));
  switch (node.type) {
    case "paragraph":
      return <p>{children}</p>;
    case "heading":
      return node.attrs?.level === 1 ? <h1>{children}</h1> : <h2>{children}</h2>;
    case "bulletList":
      return <ul>{children}</ul>;
    case "orderedList":
      return <ol start={node.attrs?.start}>{children}</ol>;
    case "listItem":
      return <li>{children}</li>;
    case "blockquote":
      return <blockquote>{children}</blockquote>;
    case "codeBlock":
      return (
        <pre>
          <code>{children}</code>
        </pre>
      );
    case "hardBreak":
      return <br />;
    case "horizontalRule":
      return <hr />;
    case "text":
      return (
        node.marks?.reduce<ReactNode>((value, mark) => {
          switch (mark.type) {
            case "bold":
              return <strong>{value}</strong>;
            case "italic":
              return <em>{value}</em>;
            case "underline":
              return <u>{value}</u>;
            case "strike":
              return <s>{value}</s>;
            case "code":
              return <code>{value}</code>;
            case "link": {
              const href = mark.attrs?.href;
              return typeof href === "string" && /^https?:\/\//i.test(href) ? (
                <a href={href} target="_blank" rel="noreferrer">
                  {value}
                </a>
              ) : (
                value
              );
            }
            default:
              return value;
          }
        }, node.text) ?? node.text
      );
    default:
      return <Fragment>{children}</Fragment>;
  }
}

function Message({
  count,
  thread,
  card,
  item,
  parent,
  reply,
  open,
  actions,
  disabled,
}: {
  count:number;
  thread:()=>void;
  card: ReactNode;
  item: Entry;
  parent?: Entry;
  reply: () => void;
  open: () => void;
  actions: ReactNode;
  disabled: boolean;
}) {
  const files = item.meta?.files ?? [];
  const text = !(card && /^https?:\/\/\S+$/i.test(item.body.trim())) && item.body !== files.map((file) => file.name).join("\n");
  const long = item.body.length > 520 || item.body.split("\n").length > 8;
  return (
    <article className={s.message} id={"message-" + item.id} tabIndex={-1}>
      <div className={s.bubble} role="group" tabIndex={0} aria-label="Open thought"
        onKeyDown={event=>{if(event.target===event.currentTarget&&event.key==="Enter")open()}}
        onClick={event=>{
          if((event.target as HTMLElement).closest("button,a,input,video,audio")||window.getSelection()?.toString())return;
          open();
        }}>
        {item.meta?.replyTo && (
          <button
            className={s.quote}
            disabled={!parent}
            onClick={() => parent && jump(parent.id)}
          >
            <Icon name="arrow-turn-left" size={16} />
            <span>{item.meta.question ?? parent?.body ?? "Couldn't find the original message"}</span>
          </button>
        )}
        {text && item.meta?.doc && !long ? (
          <div className={s.rich}>
            <RichText node={item.meta.doc} />
          </div>
        ) : (
          text && (
            <MessageText
              body={
                long
                  ? item.body.split("\n").slice(0, 8).join("\n").slice(0, 520) +
                    "…"
                  : item.body
              }
            />
          )
        )}
        {card}
        {files.map((file) => (
          <button className={s.fileLink} key={file.path} onClick={open}>
            <Icon name="paperclip" size={16} />
            {file.name}
          </button>
        ))}
        {count>0 && <Button size="md" onClick={thread} leading={<Icon name="speech-bubble"/>}>
          {replyLabel(count)}
        </Button>}
        {text && long && (
          <Button size="sm" onClick={open}>
            Read more
          </Button>
        )}
      </div>
      <div className={s.messageActions}>
        <Tooltip label="Reply">
          <Button
            aria-label="Reply"
            disabled={disabled}
            leading={<Icon name="arrow-turn-left" size={16} />}
            onClick={reply}
          />
        </Tooltip>
        {actions}
      </div>
    </article>
  );
}

export function Stream({
  comments,thread,
  previews, suggestions,
  items,
  showSpace,
  disabled,
  reply,
  open,
  actions,
}: {
  previews: Map<string,PostPreview|null|undefined>;
  suggestions: Suggestion[];
  items: Entry[];
  comments:Map<string,Entry[]>;
  thread:(item:Entry)=>void;
  showSpace: boolean;
  disabled: boolean;
  reply: (item: Entry) => void;
  open: (item: Entry) => void;
  actions: (item: Entry) => ReactNode;
}) {
  const { days, byId } = useMemo(() => {
    const days = streamDays(items);
    return {
      days: days.map(clusterMessages),
      byId: new Map(days.flat().map((item) => [item.id, item])),
    };
  }, [items]);
  return (
    <div className={s.conversation} role="log" aria-label="Stream">
      {!days.length && <p>What’s on your mind?</p>}
      {days.map((clusters) => {
        const date = new Date(created(clusters[0][0]));
        return (
          <section key={date.toDateString()}>
            <h2>{dayLabel(date)}</h2>
            {clusters.map((cluster) => {
              const last = cluster[cluster.length - 1];
              const time = new Date(created(last));
              return (
                <div key={cluster[0].id} className={s.cluster}>
                  {cluster.map((item) => (
                    <Message
                      key={item.id}
                      count={comments.get(item.id)?.length??0}
                      thread={()=>thread(item)}
                      card={previews.has(item.id) ? <PostCard entry={item} preview={previews.get(item.id)} matches={suggestions} open={id=>open(byId.get(id)??item)} /> : null}
                      item={item}
                      disabled={disabled}
                      parent={byId.get(item.meta?.replyTo ?? "")}
                      open={() => open(item)}
                      reply={() => reply(item)}
                      actions={actions(item)}
                    />
                  ))}
                  <time
                    dateTime={time.toISOString()}
                    title={time.toLocaleString()}
                  >
                    {showSpace && spaceOf(last.meta) + " · "}
                    {time.toLocaleTimeString("en-GB", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </time>
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
