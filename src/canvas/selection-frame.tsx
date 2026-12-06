import type {
  BlockResizeProps,
  ResizeDirection,
} from '@/canvas/hooks/use-block-resize';
import { cn } from '@/lib/utils';

const resizeDirections: ResizeDirection[] = [
  'n',
  'e',
  's',
  'w',
  'ne',
  'nw',
  'se',
  'sw',
];

type SelectionFrameProps = {
  getResizeHandleProps?: BlockResizeProps['getResizeHandleProps'];
};

// Resize handles and corner marks for the selected card.
export function SelectionFrame({ getResizeHandleProps }: SelectionFrameProps) {
  return (
    <>
      {getResizeHandleProps
        ? resizeDirections.map((direction) => {
            const handle = getResizeHandleProps(direction);
            return (
              <button
                key={direction}
                type="button"
                data-resize-handle
                {...handle}
                className={cn(
                  handle.className,
                  'absolute z-10 block border-0 bg-transparent p-0 opacity-0 transition-opacity focus-visible:opacity-100',
                  'hover:opacity-100',
                  direction === 'n' && 'inset-x-4 -top-2 h-4',
                  direction === 'e' && 'inset-y-4 -right-2 w-4',
                  direction === 's' && 'inset-x-4 -bottom-2 h-4',
                  direction === 'w' && 'inset-y-4 -left-2 w-4',
                  direction === 'ne' && '-top-3 -right-3 size-6',
                  direction === 'nw' && '-top-3 -left-3 size-6',
                  direction === 'se' && '-right-3 -bottom-3 size-6',
                  direction === 'sw' && '-bottom-3 -left-3 size-6',
                )}
              />
            );
          })
        : null}
      <span className="border-accent-brand bg-card absolute -top-1.5 -left-1.5 size-2 rounded-[2px] border-[1.5px]" />
      <span className="border-accent-brand bg-card absolute -top-1.5 -right-1.5 size-2 rounded-[2px] border-[1.5px]" />
      <span className="border-accent-brand bg-card absolute -bottom-1.5 -left-1.5 size-2 rounded-[2px] border-[1.5px]" />
      <span className="border-accent-brand bg-card absolute -right-1.5 -bottom-1.5 size-2 rounded-[2px] border-[1.5px]" />
    </>
  );
}
