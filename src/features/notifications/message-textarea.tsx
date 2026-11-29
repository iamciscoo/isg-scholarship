"use client";

import { useLayoutEffect, useRef, type ComponentProps } from "react";

export function MessageTextarea(props: ComponentProps<"textarea">) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const textarea = ref.current;
    if (!textarea || CSS.supports("field-sizing", "content")) return;
    const resize = () => {
      textarea.style.height = "0px";
      const borders = textarea.offsetHeight - textarea.clientHeight;
      textarea.style.height = `${textarea.scrollHeight + borders}px`;
    };
    resize();
    let width = textarea.clientWidth;
    const observer = new ResizeObserver(() => {
      if (width === textarea.clientWidth) return;
      width = textarea.clientWidth;
      resize();
    });
    observer.observe(textarea);
    return () => observer.disconnect();
  }, [props.value]);

  return <textarea {...props} ref={ref} className="notification-message-textarea" rows={4} />;
}
