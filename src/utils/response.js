export const success = (res, data, status = 200, message = 'Success') => {
  return res.status(status).json({
    success: true,
    message,
    data,
  });
};

export const error = (res, message, status = 400) => {
  return res.status(status).json({
    success: false,
    message,
  });
};
