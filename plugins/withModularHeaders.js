const { withDangerousMod } = require("@expo/config-plugins");
const fs = require("fs");

module.exports = function withModularHeaders(config) {
  return withDangerousMod(config, [
    "ios",
    (config) => {
      const podfilePath = `${config.modRequest.platformProjectRoot}/Podfile`;

      if (!fs.existsSync(podfilePath)) {
        return config;
      }

      let podfile = fs.readFileSync(podfilePath, "utf8");

      if (!podfile.includes("use_modular_headers!")) {
        podfile = podfile.replace(
          /^(require File\.join\(File\.dirname\(__FILE__\), 'node_modules\/expo\/package\.json'\).*)$/m,
          "$1\n\nuse_modular_headers!"
        );

        if (!podfile.includes("use_modular_headers!")) {
          podfile = "use_modular_headers!\n\n" + podfile;
        }

        fs.writeFileSync(podfilePath, podfile);
      }

      return config;
    },
  ]);
};
