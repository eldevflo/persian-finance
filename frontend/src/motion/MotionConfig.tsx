/**
 * MotionConfig — wraps Framer Motion's MotionConfig with `reducedMotion="user"`
 * so the entire subtree respects the OS/browser "reduce motion" setting
 * automatically, without any extra code in child components.
 */
import React from "react";
import { MotionConfig as FMMotionConfig } from "framer-motion";

interface Props {
  children: React.ReactNode;
}

export function AppMotionConfig({ children }: Props) {
  return (
    <FMMotionConfig reducedMotion="user">{children}</FMMotionConfig>
  );
}

export default AppMotionConfig;
