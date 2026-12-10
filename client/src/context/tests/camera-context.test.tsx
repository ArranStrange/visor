// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  render,
  screen,
  act,
  cleanup,
  fireEvent,
} from "@testing-library/react";
import { MockedProvider } from "@apollo/client/testing";
import { CameraProvider, useCamera } from "@/context/CameraContext";
import {
  CAMERAS_KEY,
  PRIMARY_CAMERA_KEY,
  SHOW_ALL_GENERATIONS_KEY,
  clearStoredCamera,
} from "@/context/camera-storage";
import { GET_USER_PROFILE } from "@/features/auth/graphql/users";

const mockAuth = vi.hoisted(() => ({ isAuthenticated: false }));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => mockAuth,
}));

// The context is driven through rendered controls rather than by capturing
// its setters into module scope, which the react-hooks lint rules forbid.
function Probe({
  pick,
  toggle = [],
}: {
  pick?: string | null;
  toggle?: string[];
}) {
  const camera = useCamera();

  return (
    <div>
      <span data-testid="key">{camera.cameraKey ?? "none"}</span>
      <span data-testid="name">{camera.camera?.name ?? "none"}</span>
      <span data-testid="sensor">{camera.sensorKey ?? "none"}</span>
      <span data-testid="all">{String(camera.showAllGenerations)}</span>
      <span data-testid="list">
        {camera.cameras.map((c) => c.name).join(",")}
      </span>
      <span data-testid="sensors">{camera.sensorKeys.join(",")}</span>
      {toggle.map((name) => (
        <button
          key={name}
          data-testid={`toggle-${name}`}
          onClick={() => camera.toggleCamera(name)}
        />
      ))}
      <button
        data-testid="pick"
        onClick={() => camera.setPrimaryCamera(pick ?? null)}
      />
      <button
        data-testid="show-all"
        onClick={() => camera.setShowAllGenerations(true)}
      />
    </div>
  );
}

const profileMock = (
  primaryCamera: string | null,
  myCameras: string[] = []
) => ({
  request: { query: GET_USER_PROFILE },
  result: {
    data: {
      getCurrentUser: {
        __typename: "User",
        id: "u1",
        username: "ansel",
        email: "ansel@example.com",
        avatar: null,
        bio: null,
        instagram: null,
        cameras: [],
        primaryCamera,
        myCameras,
      },
    },
  },
});

const tree = (
  mocks: ReturnType<typeof profileMock>[] = [],
  pick?: string | null,
  toggle?: string[]
) => (
  <MockedProvider mocks={mocks}>
    <CameraProvider>
      <Probe pick={pick} toggle={toggle} />
    </CameraProvider>
  </MockedProvider>
);

const renderProvider = (
  mocks: ReturnType<typeof profileMock>[] = [],
  pick?: string | null,
  toggle?: string[]
) => render(tree(mocks, pick, toggle));

const text = (id: string) => screen.getByTestId(id).textContent;
const click = (id: string) => fireEvent.click(screen.getByTestId(id));

const flush = async () => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
};

beforeEach(() => {
  localStorage.clear();
  mockAuth.isAuthenticated = false;
});

afterEach(cleanup);

describe("CameraProvider", () => {
  it("starts with no camera when nothing is stored", () => {
    renderProvider();

    expect(text("key")).toBe("none");
    expect(text("name")).toBe("none");
    expect(text("sensor")).toBe("none");
    expect(text("all")).toBe("false");
  });

  it("stores the normalized catalogue key, not the display string", () => {
    renderProvider([], "Fujifilm X-T30 II");

    click("pick");

    expect(localStorage.getItem(PRIMARY_CAMERA_KEY)).toBe("xt30ii");
    expect(text("key")).toBe("xt30ii");
    // The display name is derived from the catalogue, never from storage.
    expect(text("name")).toBe("X-T30 II");
    expect(text("sensor")).toBe("x-trans-iv");
  });

  it("hydrates lazily from a value stored by a previous session", () => {
    localStorage.setItem(PRIMARY_CAMERA_KEY, "x100vi");

    renderProvider();

    expect(text("name")).toBe("X100VI");
    expect(text("sensor")).toBe("x-trans-v");
  });

  it("discards a stored value the catalogue no longer knows", () => {
    localStorage.setItem(PRIMARY_CAMERA_KEY, "leicaq3");

    renderProvider();

    expect(text("key")).toBe("none");
  });

  it("clears the stored value when the camera is unset", () => {
    localStorage.setItem(PRIMARY_CAMERA_KEY, "xt5");
    renderProvider([], null);

    click("pick");

    expect(localStorage.getItem(PRIMARY_CAMERA_KEY)).toBeNull();
    expect(text("key")).toBe("none");
  });

  it("ignores a camera name outside the catalogue", () => {
    renderProvider([], "Nikon Z6");

    click("pick");

    expect(text("key")).toBe("none");
    expect(localStorage.getItem(PRIMARY_CAMERA_KEY)).toBeNull();
  });

  it("persists showAllGenerations across sessions", () => {
    renderProvider();
    click("show-all");
    expect(localStorage.getItem(SHOW_ALL_GENERATIONS_KEY)).toBe("true");

    cleanup();
    renderProvider();
    expect(text("all")).toBe("true");
  });

  it("survives localStorage throwing instead of blanking the app", () => {
    const getItem = vi
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new Error("denied");
      });
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);

    expect(() => renderProvider()).not.toThrow();
    expect(text("key")).toBe("none");

    getItem.mockRestore();
    consoleError.mockRestore();
  });

  it("adopts the profile's camera when this device has none", async () => {
    mockAuth.isAuthenticated = true;

    renderProvider([profileMock("X-T5")]);
    await flush();

    expect(text("key")).toBe("xt5");
    expect(localStorage.getItem(PRIMARY_CAMERA_KEY)).toBe("xt5");
  });

  it("never lets a stale profile value overwrite this device's choice", async () => {
    mockAuth.isAuthenticated = true;
    localStorage.setItem(PRIMARY_CAMERA_KEY, "xt5");

    renderProvider([profileMock("X-Pro1")]);
    await flush();

    expect(text("key")).toBe("xt5");
  });

  it("keeps a pick made while the profile query is still in flight", async () => {
    mockAuth.isAuthenticated = true;
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);

    // Nothing stored, so the profile query starts. Picking before it resolves
    // is the race: the completion handler closes over the render-time
    // cameraKey (null) and would happily install the server's body over the
    // one the user just chose.
    renderProvider([profileMock("X-Pro1")], "Fujifilm X-T30 II");
    click("pick");
    await flush();

    expect(text("key")).toBe("xt30ii");
    expect(localStorage.getItem(PRIMARY_CAMERA_KEY)).toBe("xt30ii");

    consoleError.mockRestore();
  });

  it("keeps an explicit 'no camera' made while the profile query is in flight", async () => {
    mockAuth.isAuthenticated = true;
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);

    // The nastiest shape of the race: choosing "no camera" leaves cameraKey
    // null, so a null check alone cannot tell an untouched session from a
    // deliberate clear, and the profile value lands on top of the user's
    // choice. Only a record that a local selection happened separates them.
    renderProvider([profileMock("X-Pro1")], null);
    click("pick");
    await flush();

    expect(text("key")).toBe("none");
    expect(localStorage.getItem(PRIMARY_CAMERA_KEY)).toBeNull();

    consoleError.mockRestore();
  });

  it("clears the camera and the generation preference on logout", async () => {
    mockAuth.isAuthenticated = true;
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);

    const view = renderProvider([profileMock(null)], "Fujifilm X-T30 II");
    click("pick");
    click("show-all");
    await flush();
    expect(text("key")).toBe("xt30ii");
    expect(text("all")).toBe("true");

    mockAuth.isAuthenticated = false;
    await act(async () => {
      view.rerender(tree([profileMock(null)], "Fujifilm X-T30 II"));
    });

    // Both halves of the state, in memory and in storage: the provider is not
    // remounted on logout, so anything left behind belongs to the next user.
    expect(text("key")).toBe("none");
    expect(text("all")).toBe("false");
    expect(localStorage.getItem(PRIMARY_CAMERA_KEY)).toBeNull();
    expect(localStorage.getItem(SHOW_ALL_GENERATIONS_KEY)).toBeNull();

    consoleError.mockRestore();
  });

  it("leaves an anonymous visitor's pick alone", async () => {
    renderProvider([], "Fujifilm X-T30 II");
    click("pick");
    await flush();

    // Rendering again while still signed out must not read as a logout.
    cleanup();
    renderProvider();

    expect(text("key")).toBe("xt30ii");
  });
});

describe("several cameras", () => {
  it("adds bodies in order, the first staying primary", () => {
    renderProvider([], undefined, ["X-T3", "X100VI"]);

    click("toggle-X-T3");
    click("toggle-X100VI");

    expect(text("list")).toBe("X-T3,X100VI");
    expect(text("name")).toBe("X-T3");
    expect(text("sensors")).toBe("x-trans-iv,x-trans-v");
    expect(JSON.parse(localStorage.getItem(CAMERAS_KEY) ?? "[]")).toEqual([
      "xt3",
      "x100vi",
    ]);
    expect(localStorage.getItem(PRIMARY_CAMERA_KEY)).toBe("xt3");
  });

  it("takes a body out when it's toggled again, promoting the next", () => {
    renderProvider([], undefined, ["X-T3", "X100VI"]);

    click("toggle-X-T3");
    click("toggle-X100VI");
    click("toggle-X-T3");

    expect(text("list")).toBe("X100VI");
    expect(text("name")).toBe("X100VI");
    expect(localStorage.getItem(PRIMARY_CAMERA_KEY)).toBe("x100vi");
  });

  it("lists each sensor generation once", () => {
    renderProvider([], undefined, ["X-T3", "X100V"]);

    click("toggle-X-T3");
    click("toggle-X100V");

    expect(text("sensors")).toBe("x-trans-iv");
  });

  it("restores a stored list, dropping bodies the catalogue doesn't know", () => {
    localStorage.setItem(
      CAMERAS_KEY,
      JSON.stringify(["x100vi", "leicaq3", "xt3"])
    );

    renderProvider();

    expect(text("list")).toBe("X100VI,X-T3");
  });

  it("adopts the profile's camera list over its single primary", async () => {
    mockAuth.isAuthenticated = true;

    renderProvider([profileMock("X-E4", ["X-E4", "X-H2"])]);
    await flush();

    expect(text("list")).toBe("X-E4,X-H2");
  });
});

describe("clearStoredCamera", () => {
  it("removes both keys so the next user starts clean", () => {
    localStorage.setItem(PRIMARY_CAMERA_KEY, "xt5");
    localStorage.setItem(CAMERAS_KEY, JSON.stringify(["xt5"]));
    localStorage.setItem(SHOW_ALL_GENERATIONS_KEY, "true");

    clearStoredCamera();

    expect(localStorage.getItem(PRIMARY_CAMERA_KEY)).toBeNull();
    expect(localStorage.getItem(CAMERAS_KEY)).toBeNull();
    expect(localStorage.getItem(SHOW_ALL_GENERATIONS_KEY)).toBeNull();
  });
});
