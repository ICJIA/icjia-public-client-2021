/* eslint-disable no-unused-vars */
//import { EventBus } from "@/event-bus";
import NProgress from "@/services/Progress";
let axios = require("axios");

const api = axios.create({
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  NProgress.start();
  return config;
});

api.interceptors.response.use((response) => {
  NProgress.done();
  return response;
});

// eslint-disable-next-line no-unused-vars
const dbInsert = async function ({ type, ...form }) {
  let axiosHeaders = {
    headers: {
      "Content-Type": "application/json",
      //   Authorization: `Bearer ${jwt}`,
    },
  };
  let axiosDBSubmitData = {
    type,

    form,
  };
  try {
    return await api.post(
      `https://agency5.icjia-api.cloud/api/forms`,
      JSON.stringify({ data: axiosDBSubmitData }),
      axiosHeaders
    );
  } catch (e) {
    console.log(e);

    return `${e}`;
  }
};

export { dbInsert };
