"use client";

import Link from "next/link";
import { ChevronDown, Keyboard, LogOut, Moon, Settings, Shield, Sun, Monitor } from "lucide-react";
import { useTheme } from "next-themes";
import { Avatar } from "./avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from "./ui/dropdown-menu";

type Props = { name: string; email: string | null; avatarUrl: string | null; isAdmin: boolean; collapsed?: boolean; onShortcuts: () => void };

export function UserMenu({ name, email, avatarUrl, isAdmin, collapsed, onShortcuts }: Props) {
  const { theme, setTheme } = useTheme();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={`flex w-full items-center gap-2.5 rounded-md p-1.5 text-left outline-none transition-colors hover:bg-selected focus-visible:ring-2 focus-visible:ring-ring ${collapsed ? "w-auto justify-center" : ""}`} aria-label="Account menu">
        <Avatar name={name} url={avatarUrl} size={36} />
        {collapsed && <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />}
        {!collapsed && (
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-medium leading-4">{name}</span>
            <span className="block truncate text-xs text-subtle-foreground">{email ?? (isAdmin ? "Admin" : "Member")}</span>
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent side="bottom" align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate">{email ?? name}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/settings" />}><Settings /> Settings</DropdownMenuItem>
        {isAdmin && <DropdownMenuItem render={<Link href="/admin" />}><Shield /> Admin</DropdownMenuItem>}
        <DropdownMenuItem onClick={onShortcuts}><Keyboard /> Keyboard shortcuts</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Theme</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={theme ?? "system"} onValueChange={setTheme}>
            <DropdownMenuRadioItem value="light"><Sun /> Light</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="dark"><Moon /> Dark</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="system"><Monitor /> System</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <form action="/auth/signout" method="post">
          <DropdownMenuItem render={<button type="submit" className="w-full" />}><LogOut /> Sign out</DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
