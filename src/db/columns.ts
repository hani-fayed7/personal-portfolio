import { customType } from "drizzle-orm/mysql-core";

// JSON stored as LONGTEXT. MariaDB returns JSON columns as plain text, so the
// conversion is done here rather than relying on the driver.
export const jsonText = <T>(name: string) =>
  customType<{ data: T; driverData: string }>({
    dataType: () => "longtext",
    toDriver: (value) => JSON.stringify(value),
    fromDriver: (value) => JSON.parse(value) as T,
  })(name);
