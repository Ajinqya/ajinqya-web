import type { Drop, Side, Slot } from "./column-drop";
import s from "./workspace.module.css";

export function rowCells(node: Element) {
  if (!node.matches(".node-workbenchColumns")) return [];
  return Array.from(node.querySelector("[data-node-view-content-react]")?.children ?? []);
}

export function cellBlocks(cell: Element) {
  return cell.matches("." + s.textColumn) ? Array.from(cell.children) : [cell];
}

// Measure before animating so a moving neighbour cannot change the drop target.
export function startBlockDrag(nodes: Element[], index: number, handle: HTMLElement,
  guide: HTMLElement, startX: number, startY: number, cell?: Element, sourceBlock = 0, sourceItem?: number) {
  const viewport = handle.closest("[data-radix-scroll-area-viewport]")!;
  const scrollTop = viewport.scrollTop;
  const origin = handle.offsetParent!.getBoundingClientRect();
  const boxes = nodes.map(node => node.getBoundingClientRect());

  const columns = nodes.map(node => {
    const cells = rowCells(node);
    return cells.length ? cells : [node];
  });
  const sourceColumn = cell ? columns[index].indexOf(cell) : undefined;
  const draggable = cell ? cellBlocks(cell)[sourceBlock] :
    sourceItem === undefined ? nodes[index] : nodes[index].children[sourceItem];
  const source = draggable.getBoundingClientRect();
  const allowSide = !draggable.matches("li,hr,.node-workbenchColumns");
  const canStack = !draggable.matches(".node-workbenchColumns");
  const targets = canStack ? columns.flatMap((parts, i) => {
    if (i === index && !cell && sourceItem === undefined) return [];
    const row = parts.length > 1;
    const wraps = row && parts[0].getBoundingClientRect().left === parts[1].getBoundingClientRect().left;
    return parts.map((part, column) => {
      const rect = part.getBoundingClientRect();
      const elements = cellBlocks(part);
      const blocks = elements.map(el => el.getBoundingClientRect());
      const frame = row ? null : part.querySelector("." + s.mediaFrame);
      const sideAllowed = allowSide && part !== cell && !part.matches("hr,li") &&
        (parts.length < 3 || (i === index && cell && cellBlocks(cell).length === 1)) &&
        (row || frame || part.textContent?.trim());
      return { index: i, column, elements, blocks, row, rect, sideAllowed,
        bottom: wraps ? rect.bottom : boxes[i].bottom, box: frame?.getBoundingClientRect() ?? rect };
    });
  }) : [];
  const lists = targets.flatMap(target => target.elements.flatMap((element, block) => {
    if (!element.matches("ul,ol") || element === draggable) return [];
    const items = Array.from(element.children);
    return [{ index: target.index, column: target.column, block, items,
      rect: target.blocks[block], rows: items.map(item => item.getBoundingClientRect()) }];
  }));
  let list: Drop["list"];
  let inside: Slot | undefined;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const motion = new Map<Element, Animation>();
  let offsets = new Map<Element, number>();
  let destination = index;
  let side: Side | undefined;
  let x = startX;
  let y = startY;
  let frame = 0;

  // Update the same animation in place. Recreating it on each pointer event
  // can briefly expose the original transform (especially on large images).
  function follow(node: Element, dx: number, dy: number) {
    const pose = { transform: `translate3d(${dx}px,${dy}px,0)`, position: node === handle ? "absolute" : "relative",
      zIndex: node === handle ? "5" : "4", opacity: node === handle ? 1 : .8 };
    const effect = motion.get(node)?.effect;
    if (effect instanceof KeyframeEffect) effect.setKeyframes([pose, pose]);
    else motion.set(node, node.animate([pose, pose], { duration: 0, fill: "both" }));
  }

  function glide(next: Map<Element, number>) {
    for (const node of new Set([...offsets.keys(), ...next.keys()])) {
      const offset = next.get(node) ?? 0;
      if ((offsets.get(node) ?? 0) === offset || node === draggable) continue;
      const prior = motion.get(node);
      const from = prior ? getComputedStyle(node).transform : "none";
      prior?.cancel();
      motion.set(node, node.animate([{ transform: from }, { transform: `translateY(${offset}px)` }],
        { duration: reduced ? 0 : 190, easing: "cubic-bezier(.22,.8,.25,1)", fill: "both" }));
    }
    offsets = next;
  }

  function makeSpace(elements: Element[], slot: number, next: Map<Element, number>) {
    const original = elements.indexOf(draggable);
    const gap = Math.min(source.height + 7, 120);
    elements.forEach((node, i) => {
      if (original < 0) next.set(node, i < slot ? -gap / 2 : gap / 2);
      else if (i < original && i >= slot) next.set(node, gap);
      else if (i > original && i < slot) next.set(node, -gap);
    });
  }

  function paint() {
    frame = 0;
    if (!motion.size && Math.hypot(x - startX, y - startY) < 4) return;
    const bounds = viewport.getBoundingClientRect();
    const speed = y < bounds.top + 30 ? -12 : y > bounds.bottom - 30 ? 12 : 0;
    const before = viewport.scrollTop;
    if (speed) viewport.scrollTop += speed;
    if (viewport.scrollTop !== before) frame = requestAnimationFrame(paint);
    const pointer = y + viewport.scrollTop - scrollTop;
    const dy = pointer - startY;
    const slot = boxes.findIndex(box => pointer < box.top + box.height / 2);
    const next = new Map<Element, number>();
    const run = lists.find(({ rect, rows }) =>
      x >= rect.left - 36 && x <= rect.right + 8 && rows.length &&
      pointer >= rect.top && pointer <= rect.bottom &&
      (sourceItem !== undefined || (pointer > rows[0].top + rows[0].height / 2 &&
        pointer < rows[rows.length - 1].bottom - rows[rows.length - 1].height / 2)));
    const hit = !run && targets.find(({ box, sideAllowed, row }) => {
      if (!sideAllowed) return false;
      const edge = row ? Math.min(40, box.width * .2) : Math.min(110, box.width * .32);
      return pointer > box.top + box.height * .18 && pointer < box.bottom - box.height * .18 &&
        x >= box.left - 12 && x <= box.right + 12 && Math.min(x - box.left, box.right - x) < edge;
    });
    const stack = !run && !hit && targets.find(({ row, rect, bottom }) =>
      row && x >= rect.left && x <= rect.right && pointer >= rect.top - 3 && pointer <= bottom + 3);
    const to = run || hit || stack ? index : slot < 0 ? nodes.length : slot;

    guide.parentElement!.setAttribute("data-moving", "");
    guide.hidden = false;
    list = undefined;
    guide.toggleAttribute("data-list", !!run);
    guide.toggleAttribute("data-side", !!hit);
    inside = undefined;
    side = undefined;
    guide.toggleAttribute("data-inside", !!stack);
    if (run) {
      const { rows, items, rect, index, column, block } = run;
      const at = rows.findIndex(box => pointer < box.top + box.height / 2);
      const position = at < 0 ? rows.length : at;
      list = { index, column, block, position };
      makeSpace(items, position, next);
      const edge = !position ? rect.top : position === rows.length ? rect.bottom :
        (rows[position - 1].bottom + rows[position].top) / 2;
      guide.style.left = rect.left - origin.left + "px";
      guide.style.width = rect.width + "px";
      guide.style.top = edge - origin.top + "px";
      guide.style.height = "";
    } else if (hit) {
      const right = x > hit.box.left + hit.box.width / 2;
      side = { index: hit.index, column: hit.column + Number(right) };
      guide.style.left = (right ? hit.box.right : hit.box.left) - origin.left + "px";
      guide.style.top = hit.box.top - origin.top + "px";
      guide.style.height = hit.box.height + "px";
      guide.style.width = "";
    } else if (stack) {
      const { blocks, rect } = stack;
      const before = blocks.findIndex(box => pointer < box.top + box.height / 2);
      const block = before < 0 ? blocks.length : before;
      inside = { index: stack.index, column: stack.column, block };
      makeSpace(stack.elements, block, next);
      const edge = block === 0 ? blocks[0].top : block === blocks.length
        ? blocks[block - 1].bottom : (blocks[block - 1].bottom + blocks[block].top) / 2;
      guide.style.left = rect.left - origin.left + "px";
      guide.style.top = edge - origin.top + "px";
      guide.style.width = rect.width + "px";
      guide.style.height = "";
    } else {
      const edge = to > index ? boxes[to - 1].bottom : boxes[to].top;
      guide.style.left = source.left - origin.left + "px";
      guide.style.top = edge - origin.top + "px";
      guide.style.width = source.width + "px";
      guide.style.height = "";
    }
    const dx = x - startX;
    follow(draggable, dx, dy);
    follow(handle, dx, dy);
    destination = to;
    if (!cell && sourceItem === undefined && !run && !stack && !hit) {
      nodes.forEach((node, i) => {
        if (i < index && i >= to) next.set(node, source.bottom - boxes[index - 1].bottom);
        if (i > index && i < to) next.set(node, source.top - boxes[index + 1].top);
      });
    }
    glide(next);
  }

  return {
    update(clientX: number, clientY: number) {
      x = clientX;
      y = clientY;
      if (!frame) frame = requestAnimationFrame(paint);
    },
    finish(commit?: (drop: Drop) => void) {
      cancelAnimationFrame(frame);
      if (commit) paint();
      cancelAnimationFrame(frame);
      guide.hidden = true;
      guide.parentElement?.removeAttribute("data-moving");
      if (!motion.size) return;
      const rects = nodes.map(node => node.getBoundingClientRect());
      const nested = new Map(Array.from(offsets.keys(), node => [node, node.getBoundingClientRect()]));
      nested.set(draggable, draggable.getBoundingClientRect());
      const parent = nodes[index].parentElement;
      motion.forEach(animation => animation.cancel());
      if (commit) {
        commit({ to: destination, side, inside, list, sourceItem, sourceColumn, sourceBlock });
      }
      if (reduced || !parent?.isConnected) return;
      const settling: Animation[] = [];
      function settle(node: Element, before: DOMRect) {
        const after = node.getBoundingClientRect();
        const dx = before.left - after.left;
        const dy = before.top - after.top;
        if (Math.abs(dy) + Math.abs(dx) > 1) settling.push(node.animate(
          [{ transform: `translate(${dx}px,${dy}px)` }, { transform: "none" }],
          { duration: 170, easing: "cubic-bezier(.22,.8,.25,1)" },
        ));
      }
      if (cell || side || inside || list || sourceItem !== undefined) {
        // A column or list can be rebuilt. Animate surviving neighbours only.
        for (const [node, before] of nested) if (node.isConnected) settle(node, before);
      } else {
        if (commit) {
          const [moved] = rects.splice(index, 1);
          rects.splice(destination > index ? destination - 1 : destination, 0, moved);
        }
        Array.from(parent.children).forEach((node, i) => {
          if (rects[i]) settle(node, rects[i]);
        });
      }
      if (settling.length) {
        // A responsive column wrap invalidates the pre-drop coordinates.
        const cancel = () => settling.forEach(animation => animation.cancel());
        window.addEventListener("resize", cancel, { once: true });
        void Promise.allSettled(settling.map(animation => animation.finished))
          .then(() => window.removeEventListener("resize", cancel));
      }
    },
  };
}
