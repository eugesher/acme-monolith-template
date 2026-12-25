const words = ['cron', 'enqueue', 'job', 'queue', 'redis', 'sql', 'timeout', 'ttl'];

const capitalized = (word) => `${word[0].toUpperCase()}${word.slice(1)}`;

export const technicalNameSelectorsWithout = (subjects) => {
  const banned = words.filter((word) => !subjects.includes(word));
  const first = banned.join('|');
  const inside = banned.map(capitalized).join('|');
  const constant = first.toUpperCase();

  return [
    {
      selector: `Identifier[name=/^(${first})s?(?![a-z])|(${inside})s?(?![a-z])|(^|_)(${constant})S?(_|$)/]`,
      message:
        'the inner layers say what is done, not how: the queue, the schedule and the storage are named in the adapter',
    },
  ];
};
