// src/shared/ui/Skeleton.tsx — Skeleton loaders for cards, rows, and text
import React from 'react';
import { clsx } from 'clsx';

interface SkeletonProps {
  className?: string;
  width?: string | number;
  height?: string | number;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className, width, height }) => (
  <div
    className={clsx('skeleton', className)}
    style={{ width, height: height ?? 16 }}
    aria-hidden="true"
  />
);

export const SkeletonRow: React.FC<{ cols?: number }> = ({ cols = 4 }) => (
  <tr aria-hidden="true">
    {Array.from({ length: cols }).map((_, i) => (
      <td key={i} className="px-3 py-2.5">
        <Skeleton height={14} width={`${60 + Math.random() * 30}%`} />
      </td>
    ))}
  </tr>
);

export const SkeletonCard: React.FC = () => (
  <div className="card p-4 flex flex-col gap-3" aria-hidden="true">
    <Skeleton height={20} width="60%" />
    <Skeleton height={14} width="40%" />
    <Skeleton height={14} width="80%" />
    <div className="flex gap-2 mt-2">
      <Skeleton height={32} width={80} className="rounded-lg" />
      <Skeleton height={32} width={60} className="rounded-lg" />
    </div>
  </div>
);

export const SkeletonText: React.FC<{ lines?: number }> = ({ lines = 3 }) => (
  <div className="flex flex-col gap-2" aria-hidden="true">
    {Array.from({ length: lines }).map((_, i) => (
      <Skeleton key={i} height={14} width={i === lines - 1 ? '60%' : '100%'} />
    ))}
  </div>
);

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="empty-state">
    {icon}
    <h3>{title}</h3>
    {description && <p>{description}</p>}
    {action}
  </div>
);
