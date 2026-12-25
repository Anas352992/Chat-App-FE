import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const getErr = (err) => err.response?.data?.message || "Something went wrong";

export const signupUser = createAsyncThunk(
  "auth/signup",
  async (credentials, thunkAPI) => {
    try {
      const res = await axios.post(`${BASE}/auth/signup`, credentials);
      return res.data;
    } catch (err) {
      return thunkAPI.rejectWithValue(getErr(err));
    }
  },
);

export const loginUser = createAsyncThunk(
  "auth/login",
  async (credentials, thunkAPI) => {
    try {
      const res = await axios.post(`${BASE}/auth/login`, credentials);
      return res.data;
    } catch (err) {
      // not verified yet: the login page shows the code screen
      if (err.response?.data?.needsVerification) return err.response.data;
      return thunkAPI.rejectWithValue(getErr(err));
    }
  },
);

export const verifyEmail = createAsyncThunk(
  "auth/verifyEmail",
  async (data, thunkAPI) => {
    try {
      const res = await axios.post(`${BASE}/auth/verify-email`, data);
      return res.data;
    } catch (err) {
      return thunkAPI.rejectWithValue(getErr(err));
    }
  },
);

export const ItemsonRefresh = createAsyncThunk(
  "auth/verify",
  async (_, thunkAPI) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return thunkAPI.rejectWithValue("No Token");
      const res = await axios.get(`${BASE}/auth/verify`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data;
    } catch (err) {
      return thunkAPI.rejectWithValue(getErr(err));
    }
  },
);

const setUser = (state, action) => {
  state.currentUser = {
    _id: action.payload._id,
    userName: action.payload.userName,
    userEmail: action.payload.userEmail,
  };
};

const authSlice = createSlice({
  name: "Auth",
  initialState: {
    currentUser: null,
    isLoading: false,
    isAuthLoading: false,
  },
  reducers: {
    Logout: (state) => {
      state.currentUser = null;
      localStorage.removeItem("token");
      document.cookie = "isLoggedIn=; path=/; max-age=0";
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(signupUser.pending, (s) => {
        s.isAuthLoading = true;
      })
      .addCase(signupUser.fulfilled, (s) => {
        // no token yet, the email has to be verified first
        s.isAuthLoading = false;
      })
      .addCase(signupUser.rejected, (s) => {
        s.isAuthLoading = false;
      })

      .addCase(loginUser.pending, (s) => {
        s.isAuthLoading = true;
      })
      .addCase(loginUser.fulfilled, (s, a) => {
        s.isAuthLoading = false;
        if (a.payload.needsVerification) return;
        setUser(s, a);
        localStorage.setItem("token", a.payload.token);
      })
      .addCase(loginUser.rejected, (s) => {
        s.isAuthLoading = false;
      })

      .addCase(verifyEmail.pending, (s) => {
        s.isAuthLoading = true;
      })
      .addCase(verifyEmail.fulfilled, (s, a) => {
        s.isAuthLoading = false;
        setUser(s, a);
        localStorage.setItem("token", a.payload.token);
      })
      .addCase(verifyEmail.rejected, (s) => {
        s.isAuthLoading = false;
      })

      .addCase(ItemsonRefresh.pending, (s) => {
        s.isLoading = true;
      })
      .addCase(ItemsonRefresh.fulfilled, (s, a) => {
        s.isLoading = false;
        setUser(s, a);
      })
      .addCase(ItemsonRefresh.rejected, (s) => {
        s.isLoading = false;
        s.currentUser = null;
        localStorage.removeItem("token");
      });
  },
});

export default authSlice.reducer;
export const { Logout } = authSlice.actions;
