"use client";
import { useStories } from "@/lib/stories";
import Add from "./Add";
import Viewer from "./Viewer";
export default function Stories() { const { open, adding } = useStories(); return <>{adding && <Add />}{open && !adding && <Viewer />}</>; }
