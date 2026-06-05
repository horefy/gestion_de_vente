import { db } from '@/lib/db';

type NotificationType = 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR' | 'ORDER' | 'PROMO';

export async function createNotification({
  userId,
  title,
  message,
  type = 'INFO',
  link,
}: {
  userId: string;
  title: string;
  message: string;
  type?: NotificationType;
  link?: string;
}) {
  return db.notification.create({
    data: {
      userId,
      title,
      message,
      type,
      link,
    },
  });
}

// Notify all users with a specific role
export async function notifyRole({
  role,
  title,
  message,
  type = 'INFO',
  link,
}: {
  role: string;
  title: string;
  message: string;
  type?: NotificationType;
  link?: string;
}) {
  const users = await db.user.findMany({
    where: { role, isActive: true },
    select: { id: true },
  });

  const notifications = await db.notification.createMany({
    data: users.map(user => ({
      userId: user.id,
      title,
      message,
      type,
      link,
    })),
  });

  return notifications;
}

// Notify all admins
export async function notifyAdmins({
  title,
  message,
  type = 'INFO',
  link,
}: {
  title: string;
  message: string;
  type?: NotificationType;
  link?: string;
}) {
  return notifyRole({ role: 'ADMIN', title, message, type, link });
}
