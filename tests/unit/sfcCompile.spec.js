// The unit tests' build must compile a .vue file's template; without it every
// mounted component renders nothing, and tests of what it shows pass or fail
// for the wrong reason.
import { expect } from "chai";
import { mount } from "@vue/test-utils";
import Hello from "./fixtures/sfc/Hello.vue";

describe("Unit test build: single-file components", () => {
  it("compiles a template into a render function", () => {
    expect(Hello.render).to.be.a("function");
  });

  it("renders the template with its props", () => {
    const wrapper = mount(Hello, { propsData: { name: "ICJIA" } });
    expect(wrapper.find("p.hello").text()).to.equal("Hello ICJIA");
  });
});

describe("Unit test build: components with Vuetify tags", () => {
  it("renders a Vuetify component's template", () => {
    // EventToggle holds v-btn-toggle, v-btn, v-icon and v-select.
    const EventToggle = require("@/components/EventToggle.vue").default;
    expect(EventToggle.render).to.be.a("function");
  });
});
