"use client"

import * as React from "react"
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu"
import { Check, ChevronRight, Circle } from "lucide-react"

import { cn } from "@/lib/utils"

const DropdownMenu = DropdownMenuPrimitive.Root

const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger

const DropdownMenuGroup = DropdownMenuPrimitive.Group

const DropdownMenuPortal = DropdownMenuPrimitive.Portal

const DropdownMenuSub = DropdownMenuPrimitive.Sub

const DropdownMenuRadioGroup = DropdownMenuPrimitive.RadioGroup

const DropdownMenuSubTrigger = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.SubTrigger>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubTrigger> & {
    inset?: boolean
  }
>(({ className, inset, children, ...props }, ref) => (
  <DropdownMenuPrimitive.SubTrigger
    ref={ref}
    className={cn(
      "flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none focus:bg-accent data-[state=open]:bg-accent [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
      inset && "pl-8",
      className
    )}
    {...props}
  >
    {children}
    <ChevronRight className="ml-auto" />
  </DropdownMenuPrimitive.SubTrigger>
))
DropdownMenuSubTrigger.displayName =
  DropdownMenuPrimitive.SubTrigger.displayName

const DropdownMenuSubContent = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.SubContent>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubContent>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.SubContent
    ref={ref}
    className={cn(
      "z-50 min-w-[8rem] overflow-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-lg data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 origin-[--radix-dropdown-menu-content-transform-origin]",
      className
    )}
    {...props}
  />
))
DropdownMenuSubContent.displayName =
  DropdownMenuPrimitive.SubContent.displayName

const DropdownMenuContent = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content>
>(({ className, sideOffset = 4, ...props }, ref) => {
  // Aggressively prevent body padding and overflow when menu opens
  React.useEffect(() => {
    const preventBodyScroll = () => {
      // #region agent log
      const beforeState = {
        bodyPaddingRight: document.body.style.paddingRight,
        bodyComputedPaddingRight: window.getComputedStyle(document.body).paddingRight,
        htmlOverflowX: document.documentElement.style.overflowX,
        htmlComputedOverflowX: window.getComputedStyle(document.documentElement).overflowX,
        bodyOverflow: document.body.style.overflow,
        bodyComputedOverflow: window.getComputedStyle(document.body).overflow,
        windowWidth: window.innerWidth,
        bodyWidth: document.body.scrollWidth,
        htmlWidth: document.documentElement.scrollWidth
      };
      // #endregion
      
      // Force remove padding-right and overflow hidden immediately
      if (document.body.style.paddingRight) {
        document.body.style.paddingRight = '';
      }
      if (document.body.style.overflow) {
        document.body.style.overflow = '';
      }
      // Also check computed style
      const computedStyle = window.getComputedStyle(document.body);
      if (computedStyle.paddingRight !== '0px') {
        document.body.style.paddingRight = '';
      }
      // Prevent horizontal overflow
      if (document.documentElement.style.overflowX) {
        document.documentElement.style.overflowX = '';
      }
      
      // #region agent log
      const afterState = {
        bodyPaddingRight: document.body.style.paddingRight,
        bodyComputedPaddingRight: window.getComputedStyle(document.body).paddingRight,
        htmlOverflowX: document.documentElement.style.overflowX,
        htmlComputedOverflowX: window.getComputedStyle(document.documentElement).overflowX,
        bodyOverflow: document.body.style.overflow,
        bodyComputedOverflow: window.getComputedStyle(document.body).overflow,
        windowWidth: window.innerWidth,
        bodyWidth: document.body.scrollWidth,
        htmlWidth: document.documentElement.scrollWidth
      };
      fetch('http://127.0.0.1:7242/ingest/b4c93646-d5f5-4b0e-a125-611a7b594d32',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'dropdown-menu.tsx:66',message:'preventBodyScroll called',data:{before:beforeState,after:afterState},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
      // #endregion
    };

    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/b4c93646-d5f5-4b0e-a125-611a7b594d32',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'dropdown-menu.tsx:85',message:'useEffect started',data:{bodyPaddingRight:document.body.style.paddingRight,bodyComputedPaddingRight:window.getComputedStyle(document.body).paddingRight,htmlOverflowX:document.documentElement.style.overflowX,htmlComputedOverflowX:window.getComputedStyle(document.documentElement).overflowX,windowWidth:window.innerWidth,bodyWidth:document.body.scrollWidth,htmlWidth:document.documentElement.scrollWidth},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
    // #endregion
    
    // Remove immediately
    preventBodyScroll();

    // MutationObserver for style attribute changes
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'attributes' && mutation.attributeName === 'style') {
          // #region agent log
          const target = mutation.target as HTMLElement;
          fetch('http://127.0.0.1:7242/ingest/b4c93646-d5f5-4b0e-a125-611a7b594d32',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'dropdown-menu.tsx:123',message:'MutationObserver detected style change',data:{target:target.nodeName,bodyPaddingRight:document.body.style.paddingRight,bodyComputedPaddingRight:window.getComputedStyle(document.body).paddingRight,htmlOverflowX:document.documentElement.style.overflowX,htmlComputedOverflowX:window.getComputedStyle(document.documentElement).overflowX,windowWidth:window.innerWidth,bodyWidth:document.body.scrollWidth,htmlWidth:document.documentElement.scrollWidth},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
          // #endregion
          preventBodyScroll();
        }
      });
    });
    
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['style'],
      attributeOldValue: true
    });
    
    // Also observe document for any style changes
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['style']
    });
    
    // Check periodically as aggressive fallback
    const interval = setInterval(preventBodyScroll, 50);
    
    // Listen for any focus/blur events that might trigger padding
    const handleFocus = () => preventBodyScroll();
    const handleBlur = () => preventBodyScroll();
    document.addEventListener('focusin', handleFocus);
    document.addEventListener('focusout', handleBlur);
    
    return () => {
      observer.disconnect();
      clearInterval(interval);
      document.removeEventListener('focusin', handleFocus);
      document.removeEventListener('focusout', handleBlur);
      // Ensure padding and overflow are removed on cleanup
      preventBodyScroll();
    };
  }, []);

  // #region agent log
  React.useEffect(() => {
    const checkState = () => {
      fetch('http://127.0.0.1:7242/ingest/b4c93646-d5f5-4b0e-a125-611a7b594d32',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'dropdown-menu.tsx:127',message:'Content render check',data:{bodyPaddingRight:document.body.style.paddingRight,bodyComputedPaddingRight:window.getComputedStyle(document.body).paddingRight,htmlOverflowX:document.documentElement.style.overflowX,htmlComputedOverflowX:window.getComputedStyle(document.documentElement).overflowX,windowWidth:window.innerWidth,bodyWidth:document.body.scrollWidth,htmlWidth:document.documentElement.scrollWidth},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'D'})}).catch(()=>{});
    };
    checkState();
    const interval = setInterval(checkState, 100);
    return () => clearInterval(interval);
  }, []);
  // #endregion
  
  // Prevent horizontal overflow when dropdown is open
  React.useEffect(() => {
    const contentElement = document.querySelector('[data-radix-dropdown-menu-content]');
    if (!contentElement) return;
    
    const observer = new MutationObserver(() => {
      const isOpen = contentElement.getAttribute('data-state') === 'open';
      if (isOpen) {
        // Force prevent horizontal overflow
        document.body.style.overflowX = 'hidden';
        document.documentElement.style.overflowX = 'hidden';
        document.body.style.paddingRight = '0';
        // Also check for any elements causing overflow
        const portal = document.querySelector('[data-radix-portal]');
        if (portal) {
          (portal as HTMLElement).style.maxWidth = '100vw';
          (portal as HTMLElement).style.overflowX = 'hidden';
        }
      } else {
        // Restore original overflow (but keep overflow-x hidden)
        document.body.style.overflowX = 'hidden';
        document.documentElement.style.overflowX = 'hidden';
      }
    });
    
    observer.observe(contentElement, {
      attributes: true,
      attributeFilter: ['data-state']
    });
    
    // Initial check
    const isOpen = contentElement.getAttribute('data-state') === 'open';
    if (isOpen) {
      document.body.style.overflowX = 'hidden';
      document.documentElement.style.overflowX = 'hidden';
      document.body.style.paddingRight = '0';
    }
    
    return () => {
      observer.disconnect();
      document.body.style.overflowX = '';
      document.documentElement.style.overflowX = '';
      document.body.style.paddingRight = '';
    };
  }, []);
  
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        ref={ref}
        sideOffset={sideOffset}
        className={cn(
          "z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-[8rem] overflow-y-auto overflow-x-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 origin-[--radix-dropdown-menu-content-transform-origin]",
          className
        )}
        style={{
          ...props.style,
          maxWidth: 'calc(100vw - 32px)',
        }}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  );
})
DropdownMenuContent.displayName = DropdownMenuPrimitive.Content.displayName

const DropdownMenuItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item> & {
    inset?: boolean
  }
>(({ className, inset, ...props }, ref) => (
  <DropdownMenuPrimitive.Item
    ref={ref}
    className={cn(
      "relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
      inset && "pl-8",
      className
    )}
    {...props}
  />
))
DropdownMenuItem.displayName = DropdownMenuPrimitive.Item.displayName

const DropdownMenuCheckboxItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.CheckboxItem>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.CheckboxItem>
>(({ className, children, checked, ...props }, ref) => (
  <DropdownMenuPrimitive.CheckboxItem
    ref={ref}
    className={cn(
      "relative flex cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className
    )}
    checked={checked}
    {...props}
  >
    <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
      <DropdownMenuPrimitive.ItemIndicator>
        <Check className="h-4 w-4" />
      </DropdownMenuPrimitive.ItemIndicator>
    </span>
    {children}
  </DropdownMenuPrimitive.CheckboxItem>
))
DropdownMenuCheckboxItem.displayName =
  DropdownMenuPrimitive.CheckboxItem.displayName

const DropdownMenuRadioItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.RadioItem>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.RadioItem>
>(({ className, children, ...props }, ref) => (
  <DropdownMenuPrimitive.RadioItem
    ref={ref}
    className={cn(
      "relative flex cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className
    )}
    {...props}
  >
    <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
      <DropdownMenuPrimitive.ItemIndicator>
        <Circle className="h-2 w-2 fill-current" />
      </DropdownMenuPrimitive.ItemIndicator>
    </span>
    {children}
  </DropdownMenuPrimitive.RadioItem>
))
DropdownMenuRadioItem.displayName = DropdownMenuPrimitive.RadioItem.displayName

const DropdownMenuLabel = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Label> & {
    inset?: boolean
  }
>(({ className, inset, ...props }, ref) => (
  <DropdownMenuPrimitive.Label
    ref={ref}
    className={cn(
      "px-2 py-1.5 text-sm font-semibold",
      inset && "pl-8",
      className
    )}
    {...props}
  />
))
DropdownMenuLabel.displayName = DropdownMenuPrimitive.Label.displayName

const DropdownMenuSeparator = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.Separator
    ref={ref}
    className={cn("-mx-1 my-1 h-px bg-muted", className)}
    {...props}
  />
))
DropdownMenuSeparator.displayName = DropdownMenuPrimitive.Separator.displayName

const DropdownMenuShortcut = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) => {
  return (
    <span
      className={cn("ml-auto text-xs tracking-widest opacity-60", className)}
      {...props}
    />
  )
}
DropdownMenuShortcut.displayName = "DropdownMenuShortcut"

export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuGroup,
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuRadioGroup,
}
