function StatCard({
  title,
  value,
  icon: Icon,
  description,
  iconColor,
  iconBg,
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500 font-medium">
          {title}
        </p>

        <div className={`p-3 rounded-lg ${iconBg}`}>
          <Icon size={22} className={iconColor} />
        </div>
      </div>

      <h2 className="text-2xl font-bold text-gray-900 mt-3">
        {value}
      </h2>

      <p className="text-xs text-gray-500 mt-2">
        {description}
      </p>
    </div>
  );
}

export default StatCard;
